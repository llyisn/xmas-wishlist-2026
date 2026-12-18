import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ItemModal from "./ItemModal.jsx";

import flower from "../assets/flower.svg";
import background from "../assets/background.webp";
import Silhouettes from "./Silhouettes.jsx";
import { getItems } from "../services/wishitems.js";
import { getReservations } from "../services/reservations.js";
import RegistrationForm from "./RegistrationForm.jsx";
import { supabase } from "../lib/supabaseClient.js";
import { getUsername } from "../services/profiles.js";
import { signOut } from "../services/auth.js";
import { AnimatePresence } from "motion/react";

const Illustration = () => {
  const [imageLoaded, setImageLoaded] = useState(false);

  //to position username/login btn
  const imageRef = useRef(null);
  const [userButtonPosition, setUserButtonPosition] = useState(null);
  const [showCreatorBtn, setShowCreatorBtn] = useState(false);

  //[{slug, name, is_reserved_by_me}]
  const [reservations, setReservations] = useState([]);

  //items: [{name, slug, need, want, description, cost_from, cost_to}, {...} ...]
  const [items, setItems] = useState([]);

  const [openItemSlug, setOpenItemSlug] = useState(null);

  const selectedItem = items.find((item) => item.slug === openItemSlug);

  //creator or visitor. for hiding reserved items to creator.
  const [viewMode, setViewMode] = useState(() =>
    localStorage.getItem("viewMode"),
  );

  const [showRegistration, setShowRegistration] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [loginCallback, setLoginCallback] = useState(null);

  const [userName, setUsername] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isCheckingUser, setIsCheckingUser] = useState(true);

  function handleSelectItem(slug) {
    setOpenItemSlug(slug);
  }

  useLayoutEffect(() => {
    const updatePosition = () => {
      if (!imageRef.current) return;

      const rect = imageRef.current.getBoundingClientRect();

      // find the visible part of the image
      const visibleLeft = Math.max(rect.left, 0);
      const visibleTop = Math.max(rect.top, 0);
      // const visibleRight = Math.min(rect.right, globalThis.innerWidth);
      // const visibleBottom = Math.min(rect.bottom, globalThis.innerHeight);

      setUserButtonPosition({
        left: visibleLeft + 20,
        top: visibleTop + 20,
      });
    };

    updatePosition();

    const observer = new ResizeObserver(updatePosition);
    if (imageRef.current) observer.observe(imageRef.current);

    globalThis.addEventListener("resize", updatePosition);

    return () => {
      observer.disconnect();
      globalThis.removeEventListener("resize", updatePosition);
    };
  }, []);

  async function refreshUser() {
    setIsCheckingUser(true);

    try {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        setUsername(null);
        setIsLoggedIn(false);
        return;
      }

      const username = await getUsername();

      setUsername(username);
      setIsLoggedIn(true);
    } catch (error) {
      console.error("Failed to refresh user:", error);
      setUsername(null);
      setIsLoggedIn(false);
    } finally {
      setIsCheckingUser(false);
    }
  }

  async function refreshReservations() {
    const data = await getReservations();
    setReservations(data);
  }

  function handleRequestLogin(callback) {
    setLoginCallback(() => callback);
    setShowRegistration(true);
  }

  useEffect(() => {
    async function checkSession() {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error || !session) return;

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        await supabase.auth.signOut();
      }
    }

    checkSession();
  }, []);

  useEffect(() => {
    async function initialise() {
      try {
        const [items] = await Promise.all([
          getItems(),
          refreshReservations(),
          refreshUser(),
        ]);
        setItems(items);
      } catch (error) {
        console.error("Failed to initialise wishlist:", error);
      }
    }

    initialise();
  }, []);

  function chooseMode(mode) {
    localStorage.setItem("viewMode", mode);
    setViewMode(mode);
  }

  async function handleSignOut() {
    const { error } = await signOut();
    if (error) {
      console.error("Sign out failed: ", error);
      return;
    }
    setShowLogout(false);
    await refreshUser();
  }

  return (
    <div className="fixed inset-0 overflow-hidden bg-black">
      <div
        ref={imageRef}
        className="absolute 
             left-1/2 top-1/2 max-w-none -translate-1/2
             aspect-9/21
            h-[min(131.25dvh,233.33vw)]
            md:h-[min(131.25vw,233.33dvh)] md:rotate-90"
      >
        {/* BACKGROUND */}
        <img
          src={background}
          alt="background illustration with a girl lying on bed and wishlist items around her"
          onLoad={() => setImageLoaded(true)}
          className="select-none absolute inset-0 h-full w-full"
        />

        {/* SILHOUETTES */}
        <Silhouettes
          onSelect={(slug) => {
            handleSelectItem(slug);
          }}
          reservedItems={
            !viewMode || viewMode === "creator"
              ? []
              : reservations.map((item) => item.slug)
          }
          // reservedItems={[]}
        />

        <AnimatePresence>
          {/* ITEM MODAL */}
          {openItemSlug && selectedItem && (
            <ItemModal
              onClose={() => {
                setOpenItemSlug(null);
                setShowRegistration(false);
              }}
              data={selectedItem}
              isReserved={
                viewMode === "creator"
                  ? false
                  : reservations.some((item) => item.slug === openItemSlug)
              }
              isReservedByMe={
                viewMode !== "creator" &&
                isLoggedIn &&
                reservations.some(
                  (item) =>
                    item.slug === openItemSlug && item.is_reserved_by_me,
                )
              }
              onRequestLogin={handleRequestLogin}
              refreshReservations={refreshReservations}
              isCreator={viewMode === "creator"}
            />
          )}

          {/* SIGN IN FORM */}
          {showRegistration && (
            <RegistrationForm
              onClose={() => {
                setShowRegistration(false);
                setShowCreatorBtn(false);
              }}
              onLoginSuccess={async () => {
                await refreshUser();
                await loginCallback?.();
                setLoginCallback(null);
                setShowRegistration(false);
              }}
            />
          )}
        </AnimatePresence>
      </div>

      {/* USERNAME BUTTON */}
      {userButtonPosition && (
        <div
          className="absolute z-30 flex flex-col text-sm group"
          style={{
            left: userButtonPosition.left,
            top: userButtonPosition.top,
          }}
        >
          <button
            type="button"
            className="ui-button cursor-pointer text-left hover:underline"
            onClick={() => {
              if (!isLoggedIn && viewMode !== "creator") {
                setShowRegistration((prev) => !prev);
                setShowCreatorBtn((prev) => !prev);
              } else {
                setShowLogout((prev) => !prev);
              }
            }}
          >
            {viewMode === "creator"
              ? "creator"
              : isCheckingUser
                ? "loading..."
                : isLoggedIn
                  ? userName
                  : "sign in"}
          </button>

          {viewMode !== "creator" && showLogout && (
            <button
              type="button"
              className="ui-button hover:underline"
              onClick={handleSignOut}
            >
              logout
            </button>
          )}

          {viewMode === "creator" && showLogout && (
            <button
              type="button"
              className="ui-button hover:underline mt-2"
              onClick={() => {
                chooseMode("visitor");
                setShowLogout(false);
              }}
            >
              switch to visitor
            </button>
          )}

          {viewMode === "visitor" && !isLoggedIn && (
            <button
              type="button"
              className={`ui-button mt-2 text-left hover:underline
                  ${
                    showCreatorBtn
                      ? "visible opacity-100 pointer-events-auto"
                      : "invisible opacity-0 pointer-events-none"
                  }
                  transition-all duration-200 ease-in-out
                  group-hover:visible group-hover:opacity-100
                  group-hover:pointer-events-auto`}
              onClick={() => {
                chooseMode("creator");
                setShowRegistration(false);
                setShowCreatorBtn(false);
              }}
            >
              switch to creator
            </button>
          )}
        </div>
      )}

      {/* LOADING SCREEN */}
      {!imageLoaded && (
        <div className="absolute inset-0 z-70 bg-black flex items-center justify-center">
          <img src={flower} className="animate-flower-spin w-12 h-12" alt="" />
        </div>
      )}

      {/* CREATOR Q SCREEN */}
      {!viewMode && (
        <div
          className="absolute z-50 backdrop-blur-xl left-1/2 top-1/2 max-w-none -translate-1/2
             aspect-9/21
            h-[min(131.25dvh,233.33vw)]
            md:h-[min(131.25vw,233.33dvh)] md:rotate-90"
        >
          <div className="absolute z-60 left-1/2 md:-rotate-90 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/40 p-5">
            <p className="ui-text">are you the creator of this wishlist?</p>
            <div className="flex justify-between px-1 mt-4">
              <button
                type="button"
                className="ui-button border px-2 cursor-pointer"
                onClick={() => chooseMode("creator")}
              >
                yes
              </button>
              <button
                type="button"
                className="ui-button border px-2 cursor-pointer"
                onClick={() => chooseMode("visitor")}
              >
                no
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Illustration;
