// Device Local Storage Manager
// Handles user permission request and reading audio files directly from phone/PC storage

class DeviceStorageManager {
  constructor() {
    this.importedTracks = [];
    this.hasPermission = false;
    this.directoryName = '';
  }

  /**
   * Check if File System Access API is supported
   */
  isFileSystemAccessSupported() {
    return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
  }

  /**
   * Asks user for storage access permission and imports local music files
   * Supports both modern File System Access API (showDirectoryPicker)
   * and Universal Mobile/Desktop File Input picker fallback.
   * @returns {Promise<{ success: boolean, tracks: Array, directoryName: string, error?: string }>}
   */
  async requestStorageAccess() {
    if (this.isFileSystemAccessSupported()) {
      try {
        // Request directory permission from the user
        const dirHandle = await window.showDirectoryPicker({
          id: 'aarusync-music-folder',
          mode: 'read',
          startIn: 'music'
        });

        this.directoryName = dirHandle.name;
        this.hasPermission = true;

        const files = [];
        await this.scanDirectory(dirHandle, files);

        if (files.length === 0) {
          return {
            success: true,
            tracks: [],
            directoryName: dirHandle.name,
            message: 'No supported audio files (.mp3, .m4a, .wav, .ogg, .flac) found in selected folder.'
          };
        }

        const tracks = await this.convertFilesToTracks(files);
        this.importedTracks = tracks;

        return {
          success: true,
          tracks,
          directoryName: dirHandle.name
        };
      } catch (err) {
        if (err.name === 'AbortError') {
          return {
            success: false,
            cancelled: true,
            message: 'Storage folder selection was cancelled by user.'
          };
        }
        console.warn('showDirectoryPicker failed, falling back to file input picker:', err);
        // Fallback to universal input picker
        return this.requestViaFileInput();
      }
    } else {
      // Universal fallback for mobile browsers & Safari
      return this.requestViaFileInput();
    }
  }

  /**
   * Universal Fallback: Use standard HTML5 file picker supporting folder and multiple audio selection
   */
  requestViaFileInput() {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac';
      input.multiple = true;
      input.webkitdirectory = false; // Allows picking specific songs or multiple audio tracks on mobile

      input.onchange = async () => {
        const fileList = Array.from(input.files || []);
        if (fileList.length === 0) {
          resolve({
            success: false,
            cancelled: true,
            message: 'No files selected.'
          });
          return;
        }

        const audioFiles = fileList.filter(f => 
          f.type.startsWith('audio/') || 
          /\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(f.name)
        );

        this.hasPermission = true;
        this.directoryName = 'Device Storage';
        const tracks = await this.convertFilesToTracks(audioFiles);
        this.importedTracks = tracks;

        resolve({
          success: true,
          tracks,
          directoryName: 'Device Storage'
        });
      };

      input.oncancel = () => {
        resolve({
          success: false,
          cancelled: true,
          message: 'Storage selection cancelled.'
        });
      };

      // Trigger native browser permission / file chooser prompt
      input.click();
    });
  }

  /**
   * Recursively scan directory handle for audio files
   */
  async scanDirectory(dirHandle, filesList, maxFiles = 100) {
    try {
      for await (const entry of dirHandle.values()) {
        if (filesList.length >= maxFiles) break;

        if (entry.kind === 'file') {
          if (/\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(entry.name)) {
            const file = await entry.getFile();
            filesList.push(file);
          }
        } else if (entry.kind === 'directory' && !entry.name.startsWith('.')) {
          // Scan one level of subdirectories
          try {
            for await (const subEntry of entry.values()) {
              if (filesList.length >= maxFiles) break;
              if (subEntry.kind === 'file' && /\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(subEntry.name)) {
                const subFile = await subEntry.getFile();
                filesList.push(subFile);
              }
            }
          } catch (subErr) {
            // Ignore permission / access errors on subdirectories
          }
        }
      }
    } catch (e) {
      console.warn('Directory scan error:', e);
    }
  }

  /**
   * Converts native File objects to AARUSYNC Track objects with blob URLs
   */
  async convertFilesToTracks(files) {
    const defaultCovers = [
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&auto=format&fit=crop&q=80'
    ];

    const tracks = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // Create local blob URL for uninterrupted streaming
      const blobUrl = URL.createObjectURL(file);

      // Clean title from filename
      let title = file.name.replace(/\.[^/.]+$/, '');
      let artist = 'Local Device';
      
      // Parse artist - title if separator exists in filename
      if (title.includes(' - ')) {
        const parts = title.split(' - ');
        artist = parts[0].trim();
        title = parts.slice(1).join(' - ').trim();
      }

      // Quick duration probing (defaults to 180s if probe takes too long)
      let duration = 180;
      try {
        duration = await this.probeAudioDuration(blobUrl, 1500);
      } catch (e) {
        duration = 180;
      }

      tracks.push({
        id: `dev-${Date.now()}-${i}`,
        title,
        artist,
        artistId: 'art-device',
        album: this.directoryName || 'Device Storage',
        duration: Math.round(duration) || 180,
        cover: defaultCovers[i % defaultCovers.length],
        dominantColor: '#10b981',
        audioSrc: blobUrl,
        streamUrl: blobUrl,
        source: 'device',
        providerId: 'device',
        sourceBadge: 'Device Storage',
        sourceColor: '#10b981',
        playbackType: 'html5_device_blob',
        fileSize: file.size,
        fileName: file.name,
        isAuthorized: true,
        lyrics: []
      });
    }

    return tracks;
  }

  /**
   * Probes duration of an audio blob URL via HTMLAudioElement with timeout
   */
  probeAudioDuration(blobUrl, timeoutMs = 1500) {
    return new Promise((resolve) => {
      const probeAudio = new Audio();
      let resolved = false;

      const finish = (dur) => {
        if (!resolved) {
          resolved = true;
          probeAudio.src = '';
          resolve(dur && !isNaN(dur) && isFinite(dur) ? dur : 180);
        }
      };

      const timer = setTimeout(() => finish(180), timeoutMs);

      probeAudio.addEventListener('loadedmetadata', () => {
        clearTimeout(timer);
        finish(probeAudio.duration);
      });

      probeAudio.addEventListener('error', () => {
        clearTimeout(timer);
        finish(180);
      });

      probeAudio.preload = 'metadata';
      probeAudio.src = blobUrl;
    });
  }
}

export const deviceStorageManager = new DeviceStorageManager();
