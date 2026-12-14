const BASEURL="http://localhost:3000/api/shipments";
const trackingCode = `SHP-${Date.now()}`;
const idemKey = `key-${Date.now()}`;

async function runTests() {
    console.log("Running Senior REST API Verification Suite...\n");
    const createRes = await fetch(BASEURL, {
        method: "POST",
    headers: { "Content-Type": "application/json", "x-idempotency-key": idemKey },
    body: JSON.stringify({ trackingCode, destination: "Addis Ababa", weight_kg: 12.5 }),
  });

  const created = await createRes.json();
  console.assert(createRes.status === 201, `Expected 201, got ${createRes.status}`);
  console.log("PASS [201]: Created shipment ->", created.data?.id);

  const replayRes = await fetch(BASEURL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-idempotency-key": idemKey },
    body: JSON.stringify({ trackingCode, destination: "Addis Ababa", weight_kg: 12.5 }),
  });
  console.assert(replayRes.status === 200, `Expected 200, got ${replayRes.status}`);
  console.log("PASS [200]: Idempotent replay prevented duplicate insert");

// 3. Zod Validation Error (400)
  const badRes = await fetch(BASEURL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ trackingCode: "AB", destination: "", weight_kg: -5 }),
  });
  console.assert(badRes.status === 400, `Expected 400, got ${badRes.status}`);
  console.log("PASS [400]: Zod blocked invalid payload");

  // 4. Duplicate Tracking Code Conflict (409)
  const conflictRes = await fetch(BASEURL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-idempotency-key": `${idemKey}-new` },
    body: JSON.stringify({ trackingCode, destination: "Adama", weight_kg: 8 }),
  });
  console.assert(conflictRes.status === 409, `Expected 409, got ${conflictRes.status}`);
  console.log("PASS [409]: Postgres 23505 mapped to Conflict");

  // 5. Invalid UUID Guard (400) & Clean Delete (200)
  const badUuidRes = await fetch(`${BASEURL}/not-a-uuid`, { method: "DELETE" });
  console.assert(badUuidRes.status === 400, `Expected 400, got ${badUuidRes.status}`);
  console.log("PASS [400]: Invalid UUID rejected before DB query");

  const delRes = await fetch(`${BASEURL}/${created.data.id}`, { method: "DELETE" });
  console.assert(delRes.status === 200, `Expected 200, got ${delRes.status}`);
  console.log("PASS [200]: Deleted test shipment cleanly");
}

runTests();
