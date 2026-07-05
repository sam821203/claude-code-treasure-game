import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface CredentialsForm {
  username: string;
  password: string;
}

export function AuthGate() {
  const { user, isGuest, loading, signIn, signUp, continueAsGuest } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const signInForm = useForm<CredentialsForm>({ defaultValues: { username: '', password: '' } });
  const signUpForm = useForm<CredentialsForm>({ defaultValues: { username: '', password: '' } });

  if (loading || user || isGuest) return null;

  const onSignIn = signInForm.handleSubmit(async ({ username, password }) => {
    setSubmitting(true);
    try {
      await signIn(username, password);
      toast.success(`Welcome back, ${username}!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  });

  const onSignUp = signUpForm.handleSubmit(async ({ username, password }) => {
    setSubmitting(true);
    try {
      await signUp(username, password);
      toast.success(`Account created! Welcome, ${username}!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sign up failed');
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <Dialog open onOpenChange={() => {}}>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>🏴‍☠️ Treasure Hunt Game</DialogTitle>
          <DialogDescription>Sign in to save your high score, or play as a guest.</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="signin">
          <TabsList className="w-full">
            <TabsTrigger value="signin">Sign In</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>

          <TabsContent value="signin">
            <form onSubmit={onSignIn} className="flex flex-col gap-4 mt-2">
              <div className="grid gap-2">
                <Label htmlFor="signin-username">Username</Label>
                <Input id="signin-username" autoComplete="username" {...signInForm.register('username', { required: true })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="signin-password">Password</Label>
                <Input id="signin-password" type="password" autoComplete="current-password" {...signInForm.register('password', { required: true })} />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                Sign In
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form onSubmit={onSignUp} className="flex flex-col gap-4 mt-2">
              <div className="grid gap-2">
                <Label htmlFor="signup-username">Username</Label>
                <Input id="signup-username" autoComplete="username" {...signUpForm.register('username', { required: true })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="signup-password">Password</Label>
                <Input id="signup-password" type="password" autoComplete="new-password" {...signUpForm.register('password', { required: true })} />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                Sign Up
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="relative py-2 text-center text-sm text-muted-foreground">
          <div className="absolute inset-x-0 top-1/2 border-t" />
          <span className="relative z-10 bg-background px-2">or</span>
        </div>

        <Button variant="outline" className="w-full" onClick={continueAsGuest}>
          Continue as Guest
        </Button>
      </DialogContent>
    </Dialog>
  );
}
