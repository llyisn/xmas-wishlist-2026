import { supabase } from "../lib/supabaseClient.js";

export async function getUsername() {
    const { data, error } = await supabase.rpc("get_username");

    if (error) throw error;
    return data;
}