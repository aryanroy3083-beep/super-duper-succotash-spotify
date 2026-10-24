// Automated Test Suite for AARUSYNC Audio Streaming MVP
// Validates: Authentication, Whitelist Authorization, HTTP Range 206 Seeking, Security & Error Handling

import http from 'http';

const PORT = 3001;
const BASE_URL = `http://localhost:${PORT}`;

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks)
        });
      });
    });

    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('  RUNNING AARUSYNC AUDIO STREAMING MVP TEST SUITE  ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName} - ${details}`);
      failed++;
    }
  }

  try {
    // 1. Test Backend Status
    console.log('--- 1. Backend Status API ---');
    const statusRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: '/api/local/status',
      method: 'GET'
    });

    assert(statusRes.statusCode === 200, 'GET /api/local/status returns 200 OK');
    const statusData = JSON.parse(statusRes.body.toString());
    assert(statusData.status === 'ok', 'Status payload has status: "ok"');
    assert(statusData.rangeStreamingSupported === true, 'Range streaming is supported');
    assert(statusData.tracksCount > 0, `Indexed tracks found: ${statusData.tracksCount}`);

    // 2. Test Session Authentication
    console.log('\n--- 2. Dynamic Session Authentication ---');
    const sessionRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: '/api/auth/session',
      method: 'POST'
    });

    assert(sessionRes.statusCode === 200, 'POST /api/auth/session returns 200 OK');
    const sessionData = JSON.parse(sessionRes.body.toString());
    const token = sessionData.token;
    assert(Boolean(token && token.length > 30), 'Valid crypto session token received');

    // 3. Test Session Token Verification
    const verifyRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: `/api/auth/verify?token=${encodeURIComponent(token)}`,
      method: 'GET'
    });
    assert(verifyRes.statusCode === 200, 'GET /api/auth/verify with valid token returns 200 OK');

    const verifyBadRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: `/api/auth/verify?token=invalid_fake_token_12345`,
      method: 'GET'
    });
    assert(verifyBadRes.statusCode === 401, 'GET /api/auth/verify with invalid token returns 401 Unauthorized');

    // 4. Test Unauthenticated Access Rejection (Requirement 10)
    console.log('\n--- 3. Security & Access Control ---');
    const noTokenRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: '/api/local/stream?file=sample-authorized-track.mp3',
      method: 'GET'
    });
    assert(noTokenRes.statusCode === 401, 'Stream request without token rejected with 401 Unauthorized');

    const badTokenRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: '/api/local/stream?file=sample-authorized-track.mp3&token=fake_expired_token',
      method: 'GET'
    });
    assert(badTokenRes.statusCode === 401, 'Stream request with invalid token rejected with 401 Unauthorized');

    // 5. Test Unauthorized File Rejection (Path traversal and whitelist)
    const traversalRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: `/api/local/stream?file=../../package.json&token=${encodeURIComponent(token)}`,
      method: 'GET'
    });
    assert(traversalRes.statusCode === 403, 'Path traversal attempt rejected with 403 Forbidden');

    const unwhitelistedRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: `/api/local/stream?file=unauthorized_secret.mp3&token=${encodeURIComponent(token)}`,
      method: 'GET'
    });
    assert(unwhitelistedRes.statusCode === 403, 'Unwhitelisted file rejected with 403 Forbidden');

    // 6. Test Authorized Full Playback (Requirement 2 & 12)
    console.log('\n--- 4. Authorized Track Streaming ---');
    const fullStreamRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: `/api/local/stream?file=sample-authorized-track.mp3&token=${encodeURIComponent(token)}`,
      method: 'GET'
    });

    assert(fullStreamRes.statusCode === 200, 'Authorized stream returns 200 OK');
    assert(fullStreamRes.headers['content-type'] === 'audio/mpeg', 'Content-Type is audio/mpeg');
    assert(fullStreamRes.headers['accept-ranges'] === 'bytes', 'Accept-Ranges: bytes header present');
    const totalSize = parseInt(fullStreamRes.headers['content-length'], 10);
    assert(totalSize > 0, `Track Content-Length is valid: ${totalSize} bytes`);

    // 7. Test HTTP Range 206 Seeking (Requirement 5)
    console.log('\n--- 5. HTTP Range Seeking (206 Partial Content) ---');
    // Range chunk test: first 1024 bytes
    const range1Res = await request({
      hostname: 'localhost',
      port: PORT,
      path: `/api/local/stream?file=sample-authorized-track.mp3&token=${encodeURIComponent(token)}`,
      method: 'GET',
      headers: {
        'Range': 'bytes=0-1023'
      }
    });

    assert(range1Res.statusCode === 206, 'HTTP Range request returns 206 Partial Content');
    assert(range1Res.headers['content-range'] === `bytes 0-1023/${totalSize}`, `Content-Range header correct: ${range1Res.headers['content-range']}`);
    assert(parseInt(range1Res.headers['content-length'], 10) === 1024, 'Content-Length is exactly 1024 bytes');

    // Seeking test: seek to mid-file (100,000 to 200,000)
    const rangeSeekRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: `/api/local/stream?file=sample-authorized-track.mp3&token=${encodeURIComponent(token)}`,
      method: 'GET',
      headers: {
        'Range': 'bytes=100000-199999'
      }
    });

    assert(rangeSeekRes.statusCode === 206, 'Mid-file seek returns 206 Partial Content');
    assert(rangeSeekRes.headers['content-range'] === `bytes 100000-199999/${totalSize}`, `Mid-seek Content-Range header correct`);
    assert(parseInt(rangeSeekRes.headers['content-length'], 10) === 100000, 'Mid-seek Content-Length is 100,000 bytes');

    // Open-ended range test: from byte 500,000 to end
    const openRangeRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: `/api/local/stream?file=sample-authorized-track.mp3&token=${encodeURIComponent(token)}`,
      method: 'GET',
      headers: {
        'Range': 'bytes=500000-'
      }
    });
    assert(openRangeRes.statusCode === 206, 'Open-ended range returns 206 Partial Content');
    assert(openRangeRes.headers['content-range'] === `bytes 500000-${totalSize - 1}/${totalSize}`, 'Open-ended Content-Range matches file end');

    // Invalid range test: out of bounds
    const invalidRangeRes = await request({
      hostname: 'localhost',
      port: PORT,
      path: `/api/local/stream?file=sample-authorized-track.mp3&token=${encodeURIComponent(token)}`,
      method: 'GET',
      headers: {
        'Range': `bytes=${totalSize + 1000}-${totalSize + 2000}`
      }
    });
    assert(invalidRangeRes.statusCode === 416, 'Out of bounds range returns 416 Range Not Satisfiable');

    // 8. Test YouTube URL Parser & Safe Video ID Extraction
    console.log('\n--- 6. YouTube URL Player Validation & Safety ---');
    const { extractYouTubeVideoId, fetchYouTubeMetadata } = await import('./src/utils/youtubeUrlParser.js');

    // Valid formats
    const watchCheck = extractYouTubeVideoId('https://www.youtube.com/watch?v=kPa7bsKwL-8');
    assert(watchCheck.valid && watchCheck.videoId === 'kPa7bsKwL-8', 'Parse standard watch URL: https://www.youtube.com/watch?v=kPa7bsKwL-8');

    const youtuBeCheck = extractYouTubeVideoId('https://youtu.be/mRD0-GxqHVo');
    assert(youtuBeCheck.valid && youtuBeCheck.videoId === 'mRD0-GxqHVo', 'Parse youtu.be short link: https://youtu.be/mRD0-GxqHVo');

    const shortsCheck = extractYouTubeVideoId('https://www.youtube.com/shorts/z4qL4kK1Jv0');
    assert(shortsCheck.valid && shortsCheck.videoId === 'z4qL4kK1Jv0', 'Parse YouTube Shorts URL: https://www.youtube.com/shorts/z4qL4kK1Jv0');

    const rawIdCheck = extractYouTubeVideoId('kPa7bsKwL-8');
    assert(rawIdCheck.valid && rawIdCheck.videoId === 'kPa7bsKwL-8', 'Parse direct 11-char ID: kPa7bsKwL-8');

    const mobileCheck = extractYouTubeVideoId('https://m.youtube.com/watch?v=nyuo9-OjNNg');
    assert(mobileCheck.valid && mobileCheck.videoId === 'nyuo9-OjNNg', 'Parse mobile YouTube URL: https://m.youtube.com/watch?v=nyuo9-OjNNg');

    const embedCheck = extractYouTubeVideoId('https://www.youtube.com/embed/GCdwKhTtNNw');
    assert(embedCheck.valid && embedCheck.videoId === 'GCdwKhTtNNw', 'Parse embed URL: https://www.youtube.com/embed/GCdwKhTtNNw');

    const noProtoCheck = extractYouTubeVideoId('youtube.com/watch?v=TdrL3QxjyVw');
    assert(noProtoCheck.valid && noProtoCheck.videoId === 'TdrL3QxjyVw', 'Parse URL without protocol: youtube.com/watch?v=TdrL3QxjyVw');

    // Invalid & security rejection checks
    const nonYtCheck = extractYouTubeVideoId('https://vimeo.com/12345678');
    assert(!nonYtCheck.valid, 'Reject non-YouTube domain: https://vimeo.com/12345678');

    const spoofCheck = extractYouTubeVideoId('https://attacker.com/watch?v=kPa7bsKwL-8');
    assert(!spoofCheck.valid, 'Reject spoofed domain: https://attacker.com/watch?v=kPa7bsKwL-8');

    const invalidIdCheck = extractYouTubeVideoId('https://www.youtube.com/watch?v=short');
    assert(!invalidIdCheck.valid, 'Reject invalid ID length: https://www.youtube.com/watch?v=short');

    const emptyCheck = extractYouTubeVideoId('');
    assert(!emptyCheck.valid, 'Reject empty input');

    // Metadata fetching check
    const meta = await fetchYouTubeMetadata('kPa7bsKwL-8');
    assert(Boolean(meta && meta.title && meta.cover), `YouTube metadata resolved: "${meta.title}" (${meta.artist})`);

    console.log('\n====================================================');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runTests();
