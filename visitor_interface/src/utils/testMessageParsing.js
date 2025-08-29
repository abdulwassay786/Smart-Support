// Test message parsing logic

// Test message from your WebSocket (the format you provided)
const testMessage = {
  message: {
    conversation_id: "f715423c-5209-4ab8-bfac-5809e834efaa",
    id: "14e6333b-2126-445f-b5e1-6309187b45e2",
    is_read: false,
    sender_id: "647882d1-7433-450e-88ad-5dbf7b470774",
    sender_type: "agent",
    sent_at: "2025-08-13T07:25:19.455712Z",
    text: "Hi!"
  }
};

// Function to test message parsing (same logic as in ChatWidget)
function testMessageParsing(data) {
  console.log('🧪 Testing message parsing with:', data);
  
  let messageToAdd = null;
  
  if (data.type === 'message' && data.message) {
    // Format: {type: 'message', message: {...}}
    messageToAdd = data.message;
    console.log('✅ Processing typed message:', messageToAdd);
  } else if (data.type === 'agent_message' && data.data) {
    // Format: {type: 'agent_message', data: {...}}
    messageToAdd = data.data;
    console.log('✅ Processing agent message:', messageToAdd);
  } else if (data.message && typeof data.message === 'object' && data.message.id) {
    // Format: {message: {id, text, sender_type, ...}} - Your current format
    messageToAdd = data.message;
    console.log('✅ Processing direct message object:', messageToAdd);
  } else if (data.id && data.text && data.sender_type) {
    // Format: Direct message object {id, text, sender_type, ...}
    messageToAdd = data;
    console.log('✅ Processing direct message:', messageToAdd);
  } else {
    console.warn('⚠️ Unknown message format:', data);
    return null;
  }
  
  if (messageToAdd && messageToAdd.id) {
    console.log('✅ Valid message found:', messageToAdd);
    return messageToAdd;
  } else {
    console.error('❌ Invalid message - missing required fields (id):', messageToAdd);
    return null;
  }
}

// Run the test
console.log('🚀 Running message parsing tests...\n');

// Test 1: Your current message format
console.log('Test 1: Your WebSocket message format');
const result1 = testMessageParsing(testMessage);
console.log('Result:', result1);
console.log('Should work:', result1 ? '✅ YES' : '❌ NO');
console.log('\n---\n');

// Test 2: Alternative format with type
console.log('Test 2: Typed message format');
const typedMessage = {
  type: 'message',
  message: testMessage.message
};
const result2 = testMessageParsing(typedMessage);
console.log('Result:', result2);
console.log('Should work:', result2 ? '✅ YES' : '❌ NO');
console.log('\n---\n');

// Test 3: Direct message format
console.log('Test 3: Direct message format');
const result3 = testMessageParsing(testMessage.message);
console.log('Result:', result3);
console.log('Should work:', result3 ? '✅ YES' : '❌ NO');

export { testMessageParsing };
