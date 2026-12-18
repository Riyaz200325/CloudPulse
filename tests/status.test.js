
const { test } = require("node:test");
const assert = require("node:assert");
const app = require("../server");

test("CloudPulse health endpoint works", async () => {
  const server = app.listen(0);

  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}/health`
    );

    const data = await response.json();

    assert.strictEqual(response.status, 200);
    assert.strictEqual(data.status, "healthy");
    assert.strictEqual(data.application, "CloudPulse");
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
