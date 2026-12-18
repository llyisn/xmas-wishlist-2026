import { createClient } from "https://esm.sh/@supabase/supabase-js@2"; // pin an exact version

const allowedOrigins = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const firstKey = (name: string, legacyName: string) => {
  const raw = Deno.env.get(name);
  if (raw) {
    try { return Object.values(JSON.parse(raw) as Record<string, string>)[0]; }
    catch { return raw; } // in case it's a plain string
  }
  return Deno.env.get(legacyName); // fallback to old keys
};

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const publicKey = firstKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
const secretKey = firstKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseUrl || !publicKey || !secretKey) {
  throw new Error("Missing required environment variables");
}

const clientOptions = {
  auth: { persistSession: false, autoRefreshToken: false },
};

// created once, reused across requests
const adminClient = createClient(supabaseUrl, secretKey, clientOptions);
const authClient = createClient(supabaseUrl, publicKey, clientOptions);

const getCorsHeaders = (req: Request) => {
  const origin = req.headers.get("Origin") ?? "";
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin", // tells caches the response depends on Origin
  };
  if (allowedOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
};

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  const jsonResponse = (body: object, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid request" }, 400);
  }

  const { username, password } = body;

  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !username.trim() ||
    !password ||
    username.length > 64 ||
    password.length > 256
  ) {
    return jsonResponse({ error: "Invalid username or password" }, 400);
  }

  try {
    const normalisedUsername = username.trim().toLowerCase();

    //rate limiting
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

    const [ipOk, userOk] = await Promise.all([
      adminClient.rpc("check_rate_limit", { p_key: `ip:${ip}`, p_max: 30, p_window: "15 minutes" }),
      adminClient.rpc("check_rate_limit", { p_key: `user:${normalisedUsername}`, p_max: 10, p_window: "15 minutes" }),
    ]);



    if (ipOk.data !== true || userOk.data !== true) {
      return jsonResponse({ error: "Too many attempts. Try again later." }, 429);
    }

    const { data: profile, error: profileError } = await adminClient
      .from("profile")
      .select("id")
      .eq("username", normalisedUsername)
      .maybeSingle();

    if (profileError || !profile) {
      return jsonResponse({ error: "Invalid username or password" }, 401);
    }

    const { data: userData, error: userError } =
      await adminClient.auth.admin.getUserById(profile.id);
    const email = userData?.user?.email;

    if (userError || !email) {
      return jsonResponse({ error: "Invalid username or password" }, 401);
    }

    const { data, error: loginError } =
      await authClient.auth.signInWithPassword({ email, password });

    if (loginError || !data.session) {
      return jsonResponse({ error: "Invalid username or password" }, 401);
    }

    await adminClient.from("login_attempts").delete().eq("key", `user:${normalisedUsername}`);

    return jsonResponse({ session: data.session });
  } catch (error) {
    console.error(error);
    return jsonResponse({ error: "Unable to log in" }, 500);
  }
});