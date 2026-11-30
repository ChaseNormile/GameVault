import { ArrowRight, Gamepad2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage, write } from '../api';
import type { Profile } from '../types';
import { Failure } from '../ui';

export function AuthForm({ register, authenticate }: { register: boolean; authenticate: (profile: Profile) => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from as string | undefined;
  const title = register ? 'Create your vault' : 'Sign in to GameVault';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    if (register && password !== form.get('confirmation')) {
      setError('Passwords must match.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const profile = await write<Profile>(register ? '/auth/register' : '/auth/login', 'POST', { email, password });
      authenticate(profile);
      navigate(from?.startsWith('/') && !from.startsWith('//') ? from : '/', { replace: true });
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  }

  return <div className="auth-wrap">
    <div className="auth-art" aria-hidden="true"><Gamepad2 /></div>
    <section className="panel auth-panel">
      <div className="brand-icon" aria-hidden="true"><Gamepad2 size={24} /></div>
      <h1>{title}</h1>
      <p>{register ? 'Track the games you own, what you paid, and what’s next on your wishlist.' : 'Continue to your collection, wishlist, and play progress.'}</p>
      <form onSubmit={submit}>
        {error && <Failure message={error} />}
        <fieldset disabled={pending}>
          <label>Email<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
          <div><label>Password<input type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={12} maxLength={128}
            aria-describedby={register ? 'password-hint' : undefined} /></label>{register && <small id="password-hint">Use at least 12 characters.</small>}</div>
          {register && <label>Confirm password<input type="password" name="confirmation" autoComplete="new-password" required maxLength={128} /></label>}
        </fieldset>
        <button className="primary" disabled={pending}>{pending ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
      </form>
      <p>{register ? 'Already have an account?' : 'New to GameVault?'} <Link to={register ? '/login' : '/register'} state={location.state}>{register ? 'Sign in' : 'Create an account'}</Link></p>
      <Link className="back-link" to="/discover">Browse the game catalog <ArrowRight size={16} /></Link>
    </section>
  </div>;
}
