import { motion, useDragControls } from "motion/react";
import { supabase } from "../lib/supabaseClient.js";
import { reserve, cancelReservation } from "../services/reservations.js";

const ItemModal = ({
  onClose,
  data,
  onRequestLogin,
  refreshReservations,
  isReserved,
  isReservedByMe,
  isCreator
}) => {
  const dragControls = useDragControls();

  async function completeReservation() {
    await reserve(data.slug);
    refreshReservations();
    onClose();
  }

  async function handleReserve() {
    if (isCreator) return;

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      await supabase.auth.signOut();
      onRequestLogin(completeReservation);
      return;
    }

    try {
      await completeReservation();
    } catch (error) {
      console.error("Failed to complete reservation:", error);
    }
  }

  async function handleCancelReservation() {
    if (!isReservedByMe) return;

    try {
      await cancelReservation(data.slug);
      refreshReservations();
      onClose();
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <motion.div
      className="pointer-events-none absolute md:-rotate-90 left-1/2 top-1/2 -translate-1/2 z-20 w-[80%] h-[45%] md:w-[50%] md:h-[25%] "
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
    >
      <motion.div
        key={data.slug}
        className="pointer-events-auto h-full w-full backdrop-blur-xs bg-white/80 border rounded px-4 py-1.5
    flex flex-col overflow-hidden"
        drag
        dragControls={dragControls}
        dragListener={false}
        dragMomentum={false}
      >
        {/* HEADER */}
        <div
          className="flex justify-between items-center cursor-grab action:cursor-grabbing touch-none"
          onPointerDown={(e) => dragControls.start(e)}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="ui-button m-1 text-xl"
              onClick={onClose}
            >
              ×
            </button>
            <p className="ui-heading">{data.name}</p>
          </div>

          {!isCreator && !isReserved && (
            <button
              type="button"
              className="ui-button border bg-gray-300/40 hover:bg-gray-400/40 transition duration-150 ease-linear px-2 rounded cursor-pointer"
              onClick={handleReserve}
            >
              reserve
            </button>
          )}

          {!isCreator && isReserved && !isReservedByMe && (
            <button
              type="button"
              className="ui-button border bg-gray-300/40 px-2 rounded cursor-pointer"
            >
              reserved
            </button>
          )}

          {!isCreator && isReserved && isReservedByMe && (
            <button
              type="button"
              className="ui-button border bg-gray-300/40 hover:bg-gray-400/40 transition duration-150 ease-linear px-2 rounded cursor-pointer"
              onClick={handleCancelReservation}
            >
              cancel reservation
            </button>
          )}
        </div>

        {/* BODY: INFO */}
        <div className="ui-text mt-2 flex items-center gap-2">
          <span>need: {stars(data.need)}</span>
          <span>want: {stars(data.want)}</span>
        </div>
        <span className="ui-text">
          est.cost: {data.cost_from}-{data.cost_to}₴
        </span>

        <p className="ui-text mt-2">description:</p>
        <div className="flex-1 overflow-y-auto">
          <p className="ui-text whitespace-pre-line">{data.description}</p>

          <hr className="my-3"/>
          <p className="ui-text">links:</p>
          {data.links?.map((link, index) => (
            <>
            <span className="ui-text">{index + 1}. </span>
            <a key={index} href={link} target="_blank" rel="external norefferer" className="ui-text text-purple-950 underline cursor-pointer break-all">
              {link}
            </a>
            <br/>
            <br/>
            </>
            
           
          ))}

        </div>
      </motion.div>
    </motion.div>
  );
};

export default ItemModal;

function stars(num) {
  return "★".repeat(num) + "☆".repeat(5 - num);
}
