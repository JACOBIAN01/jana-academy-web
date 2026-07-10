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

async function verifyFirebaseToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Missing or invalid authorization header",
      });
    }

    const token = authHeader.split(" ")[1];
    const decodedHeader = jwt.decode(token, { complete: true });

    if (!decodedHeader || !decodedHeader.header || !decodedHeader.header.kid) {
      return res.status(401).json({
        message: "Invalid token structure",
      });
    }

    const kid = decodedHeader.header.kid;
    const certs = await getGoogleCertificates();
    const publicCert = certs[kid];

    if (!publicCert) {
      return res.status(401).json({
        message: "Token signed by unknown certificate",
      });
    }

    const projectId = process.env.FIREBASE_PROJECT_ID || "jana-academy-web-2f5ae";

    const verified = jwt.verify(token, publicCert, {
      algorithms: ["RS256"],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
    });

    req.user = verified;
    next();
  } catch (error) {
    console.error("Firebase ID Token verification failed:", error);
    return res.status(401).json({
      message: "Unauthorized",
      error: error.message,
    });
  }
}

module.exports = { verifyFirebaseToken };
