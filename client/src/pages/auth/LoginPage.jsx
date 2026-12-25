import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { validateEmail, validatePassword } from '../../utils/validators';

export function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
    };
    setErrors(nextErrors);
    setServerError('');

    if (nextErrors.email || nextErrors.password) return;

    try {
      const user = await login(email, password);
      addToast(`Welcome back, ${user.name}!`);
      navigate(`/${user.role}`);
    } catch (err) {
      setServerError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-5/12 bg-slate-900 text-white p-10 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2 border border-white/10">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
            <span className="text-xs font-semibold tracking-wide text-blue-100">
              DM Sim Labs • Educational Sandbox
            </span>
          </div>
          <h1 className="mt-8 text-3xl font-bold tracking-tight leading-tight">
            Master Digital Advertising Without Real-World Spend Risk.
          </h1>
          <p className="mt-4 text-sm text-slate-300 leading-relaxed max-w-md">
            Launch Search, Display, Video, Shopping, App, and Demand Gen campaigns in a realistic
            simulated auction environment built for students, instructors, and academic programs.
          </p>
        </div>

        <div className="relative z-10 space-y-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-semibold text-blue-300">Realistic Auction Simulation</p>
            <p className="mt-1 text-xs text-slate-300">
              Test bidding strategies, negative keywords, Quality Score optimization, and virtual
              ROAS reporting.
            </p>
          </div>
          <p className="text-[11px] text-slate-400">
            DM Sim Labs is an independent educational platform. Not affiliated with Google LLC.
          </p>
        </div>
      </div>

      {/* Right login card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <BrandLogo />
            <Link
              to="/register"
              className="text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              Create account →
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Sign in to your workspace</h2>
            <p className="mt-1 text-xs text-slate-500">
              Enter your DM Sim Labs credentials to continue.
            </p>

            {serverError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <FormField label="Email Address" error={errors.email} required>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${inputClassName} pl-9`}
                    placeholder="you@university.edu"
                  />
                </div>
              </FormField>

              <FormField label="Password" error={errors.password} required>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClassName} pl-9`}
                    placeholder="••••••••"
                  />
                </div>
              </FormField>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                  <input type="checkbox" className="rounded border-slate-300 text-blue-600" />
                  Remember session
                </label>
                <Link to="/forgot-password" className="font-semibold text-blue-600 hover:text-blue-800">
                  Forgot password?
                </Link>
              </div>

              <Button type="submit" className="w-full" size="lg" icon={ArrowRight}>
                Sign In
              </Button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-500">
              Don&apos;t have an account yet?{' '}
              <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-800">
                Register an account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
