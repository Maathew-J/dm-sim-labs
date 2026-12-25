import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, UserPlus } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button, FormField, inputClassName } from '../../components/ui/FormControls';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { validateEmail, validatePassword, validateRequired } from '../../utils/validators';

export function RegisterPage() {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {
      name: validateRequired(form.name, 'Full name'),
      email: validateEmail(form.email),
      password: validatePassword(form.password),
    };
    setErrors(nextErrors);
    setServerError('');

    if (nextErrors.name || nextErrors.email || nextErrors.password) return;

    try {
      const user = await register(form);
      addToast(`Account created! Welcome to DM Sim Labs, ${user.name}.`);
      navigate(`/${user.role}`);
    } catch (err) {
      setServerError(err.message);
    }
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
          <h2 className="text-xl font-bold text-slate-900">Create a Simulation Account</h2>
          <p className="mt-1 text-xs text-slate-500">
            Register as a Student or Instructor to start exploring DM Sim Labs.
          </p>

          {serverError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <FormField label="Full Name" error={errors.name} required>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={`${inputClassName} pl-9`}
                  placeholder="Jordan Taylor"
                />
              </div>
            </FormField>

            <FormField label="Academic or Work Email" error={errors.email} required>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={`${inputClassName} pl-9`}
                  placeholder="jordan@university.edu"
                />
              </div>
            </FormField>

            <FormField label="Password" error={errors.password} required hint="Minimum 6 characters">
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={`${inputClassName} pl-9`}
                  placeholder="Create a password"
                />
              </div>
            </FormField>

            <FormField label="Workspace Role" required>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className={inputClassName}
              >
                <option value="student">Student — Campaign &amp; Learning Lab</option>
                <option value="teacher">Teacher — Cohort Monitoring &amp; Analytics</option>
              </select>
            </FormField>

            <Button type="submit" className="w-full" size="lg" icon={UserPlus}>
              Create Demo Account
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
