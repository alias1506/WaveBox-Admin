import { useState } from "react";
import { useNavigate } from "react-router";
import { EyeCloseIcon, EyeIcon } from "../../icons";
import Label from "../form/Label";
import Input from "../form/input/InputField";
import Button from "../ui/button/Button";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../../config/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

import { toast } from "../../utils/sweetalert";

export default function SignInForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const envEmail = import.meta.env.VITE_ADMIN_EMAIL;
    const envPassword = import.meta.env.VITE_ADMIN_PASSWORD;

    // 1. Check if input matches .env
    if (email !== envEmail || password !== envPassword) {
      toast.fire({
        icon: "error",
        title: "Invalid admin credentials.",
      });
      setIsLoading(false);
      return;
    }

    try {
      // 2. Sign in with Firebase Auth (Admin must be pre-created in Auth)
      await signInWithEmailAndPassword(auth, email, password);

      // 3. Sync with Firestore
      const adminDocRef = doc(db, "config", "admin");
      const adminDoc = await getDoc(adminDocRef);

      const needsUpdate = !adminDoc.exists() ||
        adminDoc.data().email !== email ||
        adminDoc.data().password !== password;

      if (needsUpdate) {
        // Update or create the admin config in Firestore
        await setDoc(adminDocRef, {
          email: email,
          password: password, // Note: Storing password in Firestore is generally not secure, but doing it as requested
          updatedAt: new Date().toISOString()
        });
      }

      await toast.fire({
        icon: "success",
        title: "Signed in successfully!",
      });

      // 4. Redirect to dashboard
      navigate("/");

    } catch (err: any) {
      await toast.fire({
        icon: "error",
        title: "Authentication Failed",
        text: err.message || "Please check your network or credentials.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1">
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
              Sign In
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Enter admin credentials to access the dashboard.
            </p>
          </div>
          <div>
            <form onSubmit={handleSignIn}>
              <div className="space-y-6">
                <div>
                  <Label>
                    Email <span className="text-error-500">*</span>{" "}
                  </Label>
                  <Input
                    type="email"
                    placeholder="admin@wavebox.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label>
                    Password <span className="text-error-500">*</span>{" "}
                  </Label>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <span
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
                    >
                      {showPassword ? (
                        <EyeIcon className="fill-gray-500 dark:fill-gray-400 size-5" />
                      ) : (
                        <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400 size-5" />
                      )}
                    </span>
                  </div>
                </div>
                <div>
                  <Button className="w-full" size="sm" disabled={isLoading} type="submit">
                    {isLoading ? "Signing in..." : "Sign in"}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
