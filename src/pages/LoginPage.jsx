import { useState } from "react";
import AuthLayout from "../layouts/AuthLayout.jsx";
import Button from "../components/Button.jsx";
import Input from "../components/Input.jsx";
import { apiRequest } from "../lib/api.js";

export default function LoginPage({ onLogin, initialError = "" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await apiRequest("/admin/login", {
        method: "POST",
        body: { email, password, mfa_code: mfaCode.trim() },
      });
      onLogin(data.token);
    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Admin Login" subtitle="Use your admin credentials to continue">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Input label="Authenticator / recovery code (if enabled)" value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} autoComplete="one-time-code" />
        {error && <p role="alert" className="auth-error rounded-[12px] border border-red-200 bg-[#fff1f2] px-3.5 py-2.5 text-sm text-red-700">{error}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Signing in..." : "Login"}
        </Button>
      </form>
      <div className="mt-6 text-xs text-[#667085]">This panel is restricted to authorized admins.</div>
    </AuthLayout>
  );
}



