export const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "kf_token";

const DURATION_UNITS_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

const parseDurationMs = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value * 1000;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    const match = /^(\d+)([smhd])$/i.exec(trimmed);
    if (match) {
      return Number(match[1]) * DURATION_UNITS_MS[match[2].toLowerCase()];
    }
    const asNumber = Number(trimmed);
    if (Number.isFinite(asNumber) && asNumber > 0) {
      return asNumber * 1000;
    }
  }
  return 3 * DURATION_UNITS_MS.d;
};

const getBaseCookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  const rawSameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
  const sameSite = ["lax", "strict", "none"].includes(rawSameSite)
    ? rawSameSite
    : "lax";

  return {
    httpOnly: true,
    secure: isProd || sameSite === "none",
    sameSite,
    path: "/",
  };
};

export const setAuthCookie = (res, token) => {
  const maxAge = parseDurationMs(process.env.JWT_EXPIRES_IN || "3d");
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getBaseCookieOptions(),
    maxAge,
  });
};

export const clearAuthCookie = (res) => {
  res.clearCookie(AUTH_COOKIE_NAME, getBaseCookieOptions());
};

export const extractCookieToken = (req) => {
  const cookieHeader = req.headers?.cookie;
  if (!cookieHeader || typeof cookieHeader !== "string") {
    return null;
  }

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const separatorIndex = pair.indexOf("=");
    if (separatorIndex === -1) continue;

    const name = pair.slice(0, separatorIndex).trim();
    if (name !== AUTH_COOKIE_NAME) continue;

    const rawValue = pair.slice(separatorIndex + 1).trim();
    if (!rawValue) return null;

    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }

  return null;
};
