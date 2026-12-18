import { supabase } from "../lib/supabaseClient.js";

export async function getItems() {
    const { data, error} = await supabase
        .rpc("get_wish_items");
    
    if (error) throw error;
    return data;
}