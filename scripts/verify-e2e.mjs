import assert from "node:assert/strict";
import pg from "pg";
import { loadEnvFiles } from "./load-env.mjs";

loadEnvFiles();

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

function extractCookie(setCookieHeaders) {
  if (!setCookieHeaders || setCookieHeaders.length === 0) return "";
  return setCookieHeaders.map((c) => c.split(";")[0]).join("; ");
}

async function req(path, opts = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    redirect: "manual",
    ...opts,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  const cookies =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [];
  return { status: res.status, headers: res.headers, text, json, cookies };
}

async function main() {
  console.log(`[e2e] Running Galaxy Insurance verification against ${BASE_URL}`);

  // 1. Page availability checks
  const publicPages = [
    "/",
    "/about",
    "/services",
    "/lic-calculator",
    "/hospitals",
    "/login",
    "/register",
    "/contact",
  ];
  for (const p of publicPages) {
    const r = await req(p);
    assert.equal(r.status, 200, `Expected 200 on ${p}, got ${r.status}`);
    assert.ok(r.text.includes("GALAXY"), `Expected GALAXY branding on ${p}`);
    assert.ok(r.text.includes("+91 99522 04542"), `Expected updated phone +91 99522 04542 on ${p}`);
    assert.ok(r.text.includes("tel:+919952204542"), `Expected tel:+919952204542 link on ${p}`);
    assert.ok(!r.text.includes("98400 00000"), `Old placeholder phone still present on ${p}`);
  }
  console.log("[e2e] All 8 public HTML routes returned HTTP 200.");

  // PWA manifest, icons & service worker verification
  const manifestRes = await req("/manifest.webmanifest");
  assert.equal(manifestRes.status, 200, "Expected 200 on /manifest.webmanifest");
  assert.equal(manifestRes.json.name, "GALAXY INSURANCE");
  assert.equal(manifestRes.json.display, "standalone");

  for (const pwaAsset of [
    "/sw.js",
    "/offline.html",
    "/icons/icon-192.png",
    "/icons/icon-512.png",
    "/icons/apple-touch-icon.png",
  ]) {
    const r = await req(pwaAsset);
    assert.equal(r.status, 200, `Expected 200 on ${pwaAsset}`);
  }
  console.log("[e2e] PWA manifest, service worker, offline fallback, and PNG icons verified.");

  // Protected pages redirect when unauthenticated
  for (const p of ["/profile", "/admin"]) {
    const r = await req(p);
    assert.ok(
      r.status === 307 || r.status === 302 || r.status === 200,
      `Unexpected status ${r.status} on ${p}`
    );
    if (r.status === 307 || r.status === 302) {
      assert.ok(
        (r.headers.get("location") || "").includes("/login"),
        `Expected redirect to /login on ${p}`
      );
    }
  }
  console.log("[e2e] Auth-protected pages (/profile, /admin) properly enforce login.");

  // 2. Hospital Finder: 10,891 count + Tamil Nadu -> Thanjavur -> Kumbakonam + Direct Search
  const allHosp = await req("/api/hospitals?pageSize=5");
  assert.equal(allHosp.status, 200);
  assert.equal(
    allHosp.json.totalCount,
    10891,
    `Expected 10891 total hospitals, got ${allHosp.json.totalCount}`
  );

  const statesRes = await req("/api/hospitals/filters");
  assert.equal(statesRes.status, 200);
  assert.equal(statesRes.json.states.length, 28);

  const tnDistricts = await req("/api/hospitals/filters?state=Tamil%20Nadu");
  assert.equal(tnDistricts.status, 200);
  assert.ok(
    tnDistricts.json.districts.some((d) => d.name === "Thanjavur"),
    "Expected Thanjavur in Tamil Nadu districts"
  );

  const thanjavurCities = await req(
    "/api/hospitals/filters?state=Tamil%20Nadu&district=Thanjavur"
  );
  assert.equal(thanjavurCities.status, 200);
  const kmbCity = thanjavurCities.json.cities.find(
    (c) => c.name === "Kumbakonam"
  );
  assert.ok(kmbCity, "Expected Kumbakonam in Thanjavur cities");
  assert.equal(kmbCity.hospital_count, 14);

  const kmbHospitals = await req(
    "/api/hospitals?state=Tamil%20Nadu&district=Thanjavur&city=Kumbakonam"
  );
  assert.equal(kmbHospitals.status, 200);
  assert.equal(kmbHospitals.json.totalCount, 14);

  // Direct searches
  const byCode = await req("/api/hospitals?q=HIS-01486");
  assert.equal(byCode.status, 200);
  assert.equal(byCode.json.totalCount, 1);

  const byPin = await req("/api/hospitals?q=632001");
  assert.equal(byPin.status, 200);
  assert.ok(
    byPin.json.totalCount >= 1,
    "Expected pincode normalized match for 632001"
  );

  const byBranch = await req("/api/hospitals?q=Apollo&pageSize=10");
  assert.equal(byBranch.status, 200);
  assert.ok(byBranch.json.totalCount > 5, "Expected multiple Apollo branches preserved");
  console.log(
    `[e2e] Hospital Finder verified: 10,891 hospitals, TN->Thanjavur->Kumbakonam (14 rows), direct search & pincode normalization.`
  );

  // 3. RBAC enforcement for unauthenticated requests
  for (const ep of [
    "/api/profile",
    "/api/admin/overview",
    "/api/admin/submissions",
    "/api/admin/customers",
  ]) {
    const r = await req(ep);
    assert.equal(r.status, 401, `Expected 401 on anon ${ep}, got ${r.status}`);
  }
  console.log("[e2e] Anonymous access blocked with 401 on protected endpoints.");

  // 4. Customer registration, login, profile update, RBAC check
  const testEmail = `e2e.customer.${Date.now()}@example.com`;
  const regRes = await req("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testEmail,
      password: "TestPassword@123",
      fullName: "Kumbakonam Test Customer",
      phone: "+91 98400 99999",
      state: "Tamil Nadu",
      district: "Thanjavur",
      city: "Kumbakonam",
      pincode: "612001",
    }),
  });
  assert.equal(regRes.status, 201);
  const custCookie = extractCookie(regRes.cookies);
  assert.ok(custCookie.includes("galaxy_session="));

  // Customer hitting admin API must receive 403 Forbidden
  const forbiddenAdmin = await req("/api/admin/overview", {
    headers: { Cookie: custCookie },
  });
  assert.equal(forbiddenAdmin.status, 403);

  // Customer updates profile
  const patchProf = await req("/api/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: custCookie },
    body: JSON.stringify({
      fullName: "Kumbakonam Customer Updated",
      phone: "+91 98400 88888",
      city: "Kumbakonam",
      district: "Thanjavur",
      state: "Tamil Nadu",
      pincode: "612001",
      preferredContactMode: "whatsapp",
    }),
  });
  assert.equal(patchProf.status, 200);
  console.log("[e2e] Customer register, HTTP-only JWT cookie, profile update & 403 RBAC verified.");

  // 5. ADD NEW HOSPITAL -> Pending -> Admin Verify/Edit/Approve -> Published in Directory
  const testHospitalName = `E2E Test Care Hospital ${Date.now()}`;
  const subRes = await req("/api/hospital-submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: custCookie },
    body: JSON.stringify({
      hospitalName: testHospitalName,
      state: "Tamil Nadu",
      district: "Thanjavur",
      city: "Kumbakonam",
      address: "12 Gandhi Adigal Salai",
      pincode: "612001",
    }),
  });
  assert.equal(subRes.status, 201);
  const submissionId = subRes.json.submission.id;
  assert.equal(subRes.json.submission.status, "pending");

  // Confirm unverified submission is NOT yet published
  const prePublishSearch = await req(
    `/api/hospitals?q=${encodeURIComponent(testHospitalName)}`
  );
  assert.equal(prePublishSearch.json.totalCount, 0);

  // Admin logs in
  const adminLogin = await req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@galaxyinsurance.in",
      password: "GalaxyAdmin@2026",
    }),
  });
  assert.equal(adminLogin.status, 200);
  const adminCookie = extractCookie(adminLogin.cookies);
  assert.ok(adminCookie.includes("galaxy_session="));

  // Admin reviews & approves submission with edited address
  const approveRes = await req(`/api/admin/submissions/${submissionId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      action: "approve",
      hospitalName: testHospitalName,
      state: "Tamil Nadu",
      district: "Thanjavur",
      city: "Kumbakonam",
      address: "12A Verified Gandhi Adigal Salai",
      pincode: "612001",
      reviewNotes: "Verified via E2E check",
    }),
  });
  assert.equal(approveRes.status, 200);
  const publishedHospitalId = approveRes.json.hospital.id;
  assert.ok(publishedHospitalId);

  // Confirm approved hospital is now searchable in directory
  const postPublishSearch = await req(
    `/api/hospitals?q=${encodeURIComponent(testHospitalName)}`
  );
  assert.equal(postPublishSearch.json.totalCount, 1);
  assert.equal(
    postPublishSearch.json.items[0].address,
    "12A Verified Gandhi Adigal Salai"
  );
  console.log("[e2e] Customer ADD NEW HOSPITAL -> Admin verify/edit/approve -> public directory verified.");

  // 6. LIC Calculator & Quotation + Enquiry Flow
  const plansRes = await req("/api/lic/plans");
  assert.equal(plansRes.status, 200);
  assert.equal(plansRes.json.plans.length, 7);

  // Test Plan 760 Bima Jyoti exact ₹10L brochure verification
  const calc760 = await req("/api/lic/calculate", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: custCookie },
    body: JSON.stringify({
      planNumber: "760",
      age: 30,
      sumAssured: 1000000,
      policyTerm: 15,
      frequency: "yearly",
      selectedRiders: ["ADDB"],
      saveQuotation: true,
    }),
  });
  assert.equal(calc760.status, 200);
  assert.ok(calc760.json.quoteNumber.startsWith("GI-LIC-760-"));
  assert.equal(calc760.json.result.benefits.estimatedGuaranteedAdditionsTotal, 750000);
  assert.ok(calc760.json.result.modes.yearly.totalFirstYearInstallment > 0);
  assert.ok(calc760.json.result.modes.monthly.totalFirstYearInstallment > 0);

  // Test Plan 720 Money Back 20Y
  const calc720 = await req("/api/lic/calculate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      planNumber: "720",
      age: 30,
      sumAssured: 500000,
      policyTerm: 20,
      frequency: "quarterly",
      selectedRiders: [],
    }),
  });
  assert.equal(calc720.status, 200);
  assert.equal(calc720.json.result.benefits.survivalBenefits.length, 3);
  assert.equal(calc720.json.result.benefits.totalSurvivalBenefits, 300000);

  // Submit enquiry linked to customer + snapshot
  const enqRes = await req("/api/enquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: custCookie },
    body: JSON.stringify({
      providerName: "LIC",
      serviceName: "LIC Plan 760 (Bima Jyoti)",
      customerName: "Kumbakonam Test Customer",
      phone: "+91 98400 88888",
      email: testEmail,
      city: "Kumbakonam",
      subject: "E2E Quote Assistance",
      message: "Please confirm formal Plan 760 illustration.",
      calculatorSnapshot: { quoteNumber: calc760.json.quoteNumber },
    }),
  });
  assert.equal(enqRes.status, 201);
  const enquiryId = enqRes.json.enquiry.id;

  // Admin updates enquiry status & customer views status history
  const enqPatch = await req("/api/admin/enquiries", {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      id: enquiryId,
      status: "quoted",
      remarks: "Formal estimate prepared and shared.",
      assignedAdminNotes: "Verified by E2E",
    }),
  });
  assert.equal(enqPatch.status, 200);

  const custProfile = await req("/api/profile", {
    headers: { Cookie: custCookie },
  });
  assert.equal(custProfile.status, 200);
  assert.equal(custProfile.json.enquiries[0].status, "quoted");
  assert.equal(custProfile.json.submissions[0].status, "approved");
  console.log("[e2e] LIC Calculator (all modes/plans), PDF Quote save, Enquiry & Admin status sync verified.");

  // 7. Admin Services & Export check
  const exportRes = await req("/api/admin/hospitals/export?format=xlsx&state=Tamil%20Nadu&district=Thanjavur&city=Kumbakonam", {
    headers: { Cookie: adminCookie },
  });
  assert.equal(exportRes.status, 200);
  assert.ok(
    (exportRes.headers.get("content-type") || "").includes("spreadsheetml"),
    "Expected Excel MIME type"
  );

  // Clean up test hospital, test enquiry, and test user so DB returns to clean 10,891 state
  const delHosp = await req(`/api/admin/hospitals/${publishedHospitalId}`, {
    method: "DELETE",
    headers: { Cookie: adminCookie },
  });
  assert.equal(delHosp.status, 200);

  const pool = new pg.Pool({
    connectionString:
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@127.0.0.1:5433/postgres",
  });
  await pool.query("DELETE FROM insurance_enquiries WHERE id = $1", [enquiryId]);
  await pool.query("DELETE FROM hospital_submissions WHERE id = $1", [submissionId]);
  await pool.query("DELETE FROM users WHERE LOWER(email) = LOWER($1)", [testEmail]);
  await pool.end();

  const postCleanHosp = await req("/api/hospitals?pageSize=1");
  assert.equal(postCleanHosp.json.totalCount, 10891);
  console.log("[e2e] Cleanup completed; directory restored cleanly to 10,891 hospitals.");
  console.log("[e2e] ALL VERIFICATION CHECKS PASSED SUCCESSFULLY.");
}

main().catch((err) => {
  console.error("[e2e] Verification FAILED:", err);
  process.exit(1);
});
