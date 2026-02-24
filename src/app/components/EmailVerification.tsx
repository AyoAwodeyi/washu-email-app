import { useState } from 'react';
import { Mail, CheckCircle, Send, ShieldCheck } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

export function EmailVerification() {
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Request the 6-digit code
  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const emailLower = email.toLowerCase();
    // Validate WashU domain before sending
    if (!emailLower.endsWith('@wustl.edu') && !emailLower.endsWith('@washu.edu')) {
      setError('Only WashU email addresses are allowed (@wustl.edu or @washu.edu)');
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await fetch(
        `https://zvlucappovvsbvbljfub.supabase.co/functions/v1/make-server-fa08b3cc/send-code`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`
          },
          body: JSON.stringify({ email: email })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to send verification code');
        return;
      }

      setIsSent(true);
    } catch (err) {
      setError('Failed to send verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify the 6-digit code against the new backend endpoint
  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch(
        `https://zvlucappovvsbvbljfub.supabase.co/functions/v1/make-server-fa08b3cc/verify-code`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`
          },
          body: JSON.stringify({ email, code: verificationCode })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Invalid code. Please try again.');
        return;
      }

      setIsVerified(true);
    } catch (err) {
      setError('Verification failed. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setIsSent(false);
    setIsVerified(false);
    setError('');
    setEmail('');
    setVerificationCode('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-blue-100 p-3 rounded-full">
              {isVerified ? (
                <CheckCircle className="size-8 text-green-600" />
              ) : isSent ? (
                <ShieldCheck className="size-8 text-blue-600" />
              ) : (
                <Mail className="size-8 text-blue-600" />
              )}
            </div>
          </div>
          <CardTitle className="text-2xl text-center">
            {isVerified ? "Verified" : isSent ? "Enter Code" : "Email Verification"}
          </CardTitle>
          <CardDescription className="text-center">
            {isVerified 
              ? "Your WashU identity has been confirmed" 
              : isSent 
              ? `Enter the 6-digit code sent to ${email}` 
              : "Enter your WashU email to receive a verification code"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isVerified ? (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center text-green-800 text-sm font-medium">
                Verification Successful!
              </div>
              <Button onClick={handleReset} variant="outline" className="w-full">
                Start Over
              </Button>
            </div>
          ) : !isSent ? (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@wustl.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white"
                  required
                />
              </div>
              
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Sending..." : "Send Verification Code"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="code">6-Digit Code</Label>
                <Input
                  id="code"
                  type="text"
                  placeholder="000000"
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  className="text-center text-2xl tracking-[0.5em] font-mono bg-white"
                  required
                />
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Verifying..." : "Verify Code"}
              </Button>
              <Button onClick={() => setIsSent(false)} variant="ghost" className="w-full text-xs">
                Back to email
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}