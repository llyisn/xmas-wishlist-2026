import { useState } from "react";
import { motion } from "motion/react";
import flower from "../assets/flower.svg";
import { signIn, signUp } from "../services/auth.js";

const RegistrationForm = ({ onClose, onLoginSuccess }) => {
  const [signMode, setSignMode] = useState("signin");

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    setIsLoading(true);
    setError("");
    try {
      let user;
      if (signMode === "signup") {
        user = await signUp(username, email, password);
      } else if (signMode === "signin") {
        user = await signIn(username, password);
      }

      //onLoginSuccess is used when user was requested to log in when they were trying to reserve an item
      if (onLoginSuccess) {
        await onLoginSuccess(user.id);
      }

      onClose();
    } catch (error) {
      setError(error.message || "registration failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <motion.div
      className="absolute md:-rotate-90 left-1/2 top-1/2 -translate-1/2 z-20 w-[80%] h-[45%] md:w-[50%] md:h-[25%] backdrop-blur-xs bg-white/80 border rounded px-4 py-1.5
    flex flex-col overflow-hidden"
      drag
      dragMomentum={false}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
    >
      {/* close btn */}
      <div className="flex items-center">
        <button type="button" className="m-1 text-xl" onClick={onClose}>
          ×
        </button>
      </div>

      {/* header */}
      <p className="mx-auto ui-heading">
        <span
          className={`${signMode === "signin" ? "underline" : ""}`}
          onClick={() => {
            setSignMode("signin");
            setError("");
          }}
        >
          sign in
        </span>{" "}
        /{" "}
        <span
          className={`${signMode === "signup" ? "underline" : ""}`}
          onClick={() => {
            setSignMode("signup");
            setError("");
          }}
        >
          sign up
        </span>
      </p>

      <form
        className="ui-text"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        {/* name */}
        <div className="flex flex-col">
          <label htmlFor="username">username</label>
          <input
            type="text"
            id="username"
            className="outline-none border"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        {signMode === "signup" && (
          <div className="flex flex-col">
            <label htmlFor="email">email</label>
            <input
              type="email"
              id="email"
              className="outline-none border"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        )}

        {/* password */}
        <div className="flex flex-col">
          <label htmlFor="password">password</label>
          <input
            type="password"
            id="password"
            className="outline-none border"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error !== "" && <p className="text-xs italic text-red-300">{error}</p>}

        <button
          type="submit"
          className="ui-button block mt-5 mx-auto border px-4"
        >
          {isLoading ? "please wait..." : "continue"}
        </button>
      </form>

      <img
        src={flower}
        alt="flower"
        className={`w-[clamp(20px,15vw,64px)] md:w-[clamp(10px,5vh,60px) m-auto ${isLoading ? "animate-flower-spin" : ""}`}
      />
    </motion.div>
  );
};

export default RegistrationForm;
