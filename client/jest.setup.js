// Polyfill TextEncoder/TextDecoder for jsdom
const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
require('@testing-library/jest-dom');

// Global fetch mock for tests
if (!global.fetch) {
	global.fetch = (...args) =>
		Promise.resolve({
			ok: true,
			status: 200,
			json: async () => ({}),
			text: async () => '',
		});
}
