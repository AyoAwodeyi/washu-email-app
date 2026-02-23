import { useState } from 'react';
import { Mail, CheckCircle, Send } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

export function EmailVerification() {
  const [isSent, setIsSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Hardcoded email
  const HARDCODED_EMAIL = 'student@wustl.edu'; // Change this to your email

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    setIsLoading(true);
    
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-fa08b3cc/send-code`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`
          },
          body: JSON.stringify({ email: HARDCODED_EMAIL })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error('Error sending code:', data);
        setError(data.error || 'Failed to send verification code');
        setIsLoading(false);
        return;
      }

      console.log('Code sent successfully:', data);
      setIsSent(true);
    } catch (err) {
      console.error('Error:', err);
      setError('Failed to send verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setIsSent(false);
    setError('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-blue-100 p-3 rounded-full">
              <Mail className="size-8 text-blue-600" />
            </div>
          </div>
          <CardTitle className="text-2xl text-center">Email Verification</CardTitle>
          <CardDescription className="text-center">
            Enter your WashU email to receive a verification code
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!isSent ? (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={HARDCODED_EMAIL}
                  disabled
                  className="bg-gray-50"
                />
                <p className="text-xs text-gray-500">Code will be sent to this email</p>
              </div>
              
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="animate-spin mr-2">⏳</span>
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="size-4 mr-2" />
                    Send Verification Code
                  </>
                )}
              </Button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2 text-green-700">
                  <CheckCircle className="size-5" />
                  <span>Code sent successfully!</span>
                </div>
                <div className="text-sm text-green-600">
                  Sent to: <span className="font-medium">{HARDCODED_EMAIL}</span>
                </div>
                <div className="mt-4 p-4 bg-white rounded border border-green-300">
                  <p className="text-sm text-gray-700 text-center">
                    Please check your email inbox for the verification code.
                  </p>
                  <p className="text-xs text-gray-500 text-center mt-2">
                    The code will expire in 10 minutes.
                  </p>
                </div>
              </div>
              <Button 
                onClick={handleReset}
                variant="outline"
                className="w-full"
              >
                Send Another Code
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}