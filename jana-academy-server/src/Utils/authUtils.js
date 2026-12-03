const jwt = require("jsonwebtoken");

let cachedCertificates = {};
let certificatesExpiry = 0;

async function getGoogleCertificates() {
  const now = Date.now();
  if (Object.keys(cachedCertificates).length > 0 && now < certificatesExpiry) {
    return cachedCertificates;
  }

  try {
    const res = await fetch(
      "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com"
    );
    if (!res.ok) {
      throw new Error("Failed to fetch Google certificates");
    }

    const cacheControl = res.headers.get("cache-control");
    let maxAge = 3600;
    if (cacheControl) {
      const match = cacheControl.match(/max-age=(\d+)/);
      if (match) {
        maxAge = parseInt(match[1], 10);
      }
    }

    cachedCertificates = await res.json();
    certificatesExpiry = now + maxAge * 1000;
    return cachedCertificates;
  } catch (err) {
    console.error("Error fetching Google public certificates:", err);
    throw err;
  }
}

async function verifyFirebaseIdToken(token) {
  const decodedHeader = jwt.decode(token, { complete: true });

  if (!decodedHeader || !decodedHeader.header || !decodedHeader.header.kid) {
    throw new Error("Invalid token structure");
  }

  const kid = decodedHeader.header.kid;
  const certs = await getGoogleCertificates();
  const publicCert = certs[kid];

  if (!publicCert) {
    throw new Error("Token signed by unknown certificate");
  }

  const projectId = process.env.FIREBASE_PROJECT_ID || "jana-academy-web-2f5ae";

  const verified = jwt.verify(token, publicCert, {
    algorithms: ["RS256"],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
  });

  // Firebase requires a non-empty `sub` (the user's UID); jwt.verify does not check it.
  if (typeof verified.sub !== "string" || verified.sub.length === 0) {
    throw new Error("Token is missing a subject");
  }

  return verified;
}

module.exports = {
  verifyFirebaseIdToken,
};
