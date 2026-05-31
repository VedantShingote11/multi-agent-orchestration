// Test database file
const { connectDB } = require('../lib/db/mongoose');
const { saveSession, getSession, listSessions } = require('../lib/db/session-store');

async function run() {
  console.log('Starting DB test...');
  try {
    const conn = await connectDB();
    console.log('Connect result:', conn ? 'Connected' : 'No connection (in-memory mode)');
    
    const id = 'test-session-123';
    console.log('Saving session...');
    const saved = await saveSession(id, {
      name: 'Test Project',
      prompt: 'Create a test project',
      status: 'idle'
    });
    console.log('Saved session:', saved);

    console.log('Listing sessions...');
    const list = await listSessions();
    console.log('Session list:', list);

    console.log('Retrieving session...');
    const fetched = await getSession(id);
    console.log('Fetched session:', fetched);
  } catch (e) {
    console.error('ERROR during test:', e);
  }
}

run();
