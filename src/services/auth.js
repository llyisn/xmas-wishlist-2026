import { supabase } from "../lib/supabaseClient.js";

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

export async function signUp(username, email, password) {
  const u = username.trim().toLowerCase();
  if (!USERNAME_RE.test(u))
    throw new Error("Username rules: 3–20 chars, a-z, 0-9, _");

  const { data: free } = await supabase.rpc("username_available", { u });
  if (!free) throw new Error("Username already taken");

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { username: u }, // read by the trigger
    },
  });

  if (error) throw error;

  if (!data.session) {
    throw new Error("Could not sign up. Check your details and try again.");
  }

  return data.user;
}

export async function signIn(username, password) {
  const { data, error } = await supabase.functions.invoke("login", {
    body: { username, password },
  });

  if (error || !data?.session) throw new Error("Invalid username or password");

  const { access_token, refresh_token } = data.session;
  const { data: sessionData, error: sessionError } =
    await supabase.auth.setSession({ access_token, refresh_token });

  if (sessionError) throw new Error("Could not start session");

  return sessionData.user;
}

export const signOut = () => supabase.auth.signOut();
