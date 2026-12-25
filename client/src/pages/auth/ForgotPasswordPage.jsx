import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2, Send } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { validateEmail } from '../../utils/validators';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const err = validateEmail(email);
    setError(err);
    if (err) return;
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <Link to="/login" className="text-xs font-semibold text-blue-600 hover:text-blue-800">
            ← Back to Sign In
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          {!sent ? (
            <>
              <h2 className="text-xl font-bold text-slate-900">Reset your password</h2>
              <p className="mt-1 text-xs text-slate-500">
                Enter your registered email and we will simulate sending reset instructions.
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <FormField label="Email Address" error={error} required>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`${inputClassName} pl-9`}
                      placeholder="student@dmsimlabs.edu"
                    />
                  </div>
                </FormField>

                <Button type="submit" className="w-full" size="lg" icon={Send}>
                  Send Reset Link
                </Button>
              </form>
            </>
          ) : (
            <div className="text-center py-4 space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Reset Instructions Simulated</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                In a live deployment, a password reset link would be dispatched to{' '}
                <span className="font-semibold text-slate-900">{email}</span>. For this frontend
                demo, you can return to Sign In and use any quick demo account.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Return to Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
