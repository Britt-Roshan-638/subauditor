// app/razorpay-checkout/page.tsx — Razorpay checkout page for handling payments

"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Loader2, AlertCircle, ShieldCheck } from "lucide-react";
import loadScript from "@/lib/loadScript";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Get subscription_id from query params
    const subscriptionId = searchParams.get("subscription_id");

    if (!subscriptionId) {
      setError("Invalid payment request. Missing subscription ID.");
      setIsLoading(false);
      return;
    }

    // Initialize Razorpay
    const initializePayment = async () => {
      try {
        const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
        if (!keyId) {
          setError("Razorpay is not configured. Please contact support.");
          setIsLoading(false);
          return;
        }

        // Load Razorpay SDK using shared utility
        await loadScript("https://checkout.razorpay.com/v1/checkout.js");

        const options = {
          key: keyId,
          subscription_id: subscriptionId,
          name: "SubAuditor",
          description: "Pro Plan - Monthly",
          image: "/logo.png",
          handler: async function (response: any) {
            // Handle successful payment — verify with server
            setIsLoading(false);
            setIsVerifying(true);
            try {
              // Verify payment on server
              const verifyResponse = await fetch("/api/razorpay/verify-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  paymentId: response.razorpay_payment_id,
                  subscriptionId: subscriptionId,
                  signature: response.razorpay_signature,
                }),
              });

              const verifyResult = await verifyResponse.json();
              if (verifyResult.success) {
                setIsVerifying(false);
                setSuccess(true);
                // Redirect to dashboard after a brief delay
                setTimeout(() => {
                  router.push("/dashboard?payment=success");
                }, 1500);
              } else {
                setIsVerifying(false);
                setError("Payment verification failed!");
              }
            } catch (err) {
              console.error("Error verifying payment:", err);
              setIsVerifying(false);
              setError("Payment verification failed!");
            }
          },
          prefill: {
            name: "",
            email: "",
            contact: "",
          },
          notes: {
            address: "SubAuditor Pro Subscription",
          },
          theme: {
            color: "#7F00FF",
          },
          modal: {
            ondismiss: function () {
              setError("Payment cancelled");
              setIsLoading(false);
            },
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } catch (err) {
        console.error("Error initializing Razorpay:", err);
        setError("Failed to initialize payment gateway. Please try again.");
        setIsLoading(false);
      }
    };

    initializePayment();
  }, [router, searchParams]);

  if (isVerifying) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-violet to-violet-dim p-6">
        <div className="text-center">
          <ShieldCheck className="mx-auto h-12 w-12 text-primary-foreground animate-pulse" />
          <p className="mt-4 text-xl font-semibold text-primary-foreground">
            Verifying payment...
          </p>
          <p className="mt-2 text-sm text-primary-foreground/70">
            Please wait while we confirm your transaction.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-violet to-violet-dim p-6">
        <div className="text-center">
          <Loader2 className="mx-auto h-12 w-12 text-primary-foreground animate-spin" />
          <p className="mt-4 text-xl font-semibold text-primary-foreground">
            Processing payment...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-violet to-violet-dim p-6">
        <div className="text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive" />
          <p className="mt-4 text-xl font-semibold text-destructive">
            {error}
          </p>
          <button
            onClick={() => router.push("/pricing")}
            className="mt-6 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm bg-violet text-white hover:bg-violet/90"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-emerald to-emerald-dark p-6">
        <div className="text-center">
          <Check className="mx-auto h-12 w-12 text-success" />
          <p className="mt-4 text-xl font-semibold text-primary-foreground">
            Payment successful! Your Pro subscription is now active.
          </p>
          <p className="mt-2 text-muted-foreground">
            Redirecting to dashboard...
          </p>
        </div>
      </div>
    );
  }

  return null;
}

export default function RazorpayCheckoutPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-violet to-violet-dim p-6">
        <div className="text-center">
          <Loader2 className="mx-auto h-12 w-12 text-primary-foreground animate-spin" />
          <p className="mt-4 text-xl font-semibold text-primary-foreground">Loading...</p>
        </div>
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}