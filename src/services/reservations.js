import { supabase } from "../lib/supabaseClient.js";

export async function getReservations() {
    const { data, error } = await supabase
        .rpc("get_reservations"); //item_slug, item_name, is_reserved_by_me

    if (error) throw error;

    return data;
}

export async function reserve(itemSlug) {
  const {error} = await supabase.rpc("reserve_item", {
    p_slug: itemSlug
  });
  
  if (error?.code === '23505') throw new Error('Someone has already reserved this')
  if (error) throw error
}

export async function cancelReservation(itemSlug) {
 const { error } = await supabase
    .rpc("cancel_reservation", {
      p_slug: itemSlug
    });

 if (error) throw error;
}