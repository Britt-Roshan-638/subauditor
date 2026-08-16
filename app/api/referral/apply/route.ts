// app/api/referral/apply/route.ts — apply a referral code to the current user.

import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import prisma from "@/lib/prisma";

/**
 * Validates referral code format: alphanumeric + hyphens, minimum 6 characters.
 */
function isValidReferralCode(code: string): boolean {
  return /^[A-Za-z0-9-]{6,}$/.test(code);
}

export async function POST(request: NextRequest) {
  const { user, error } = await requireAuth(request);
  if (error) return error;

  try {
    const { code } = await request.json();

    if (!code || typeof code !== "string") {
      return NextResponse.json(
        { success: false, error: "Invalid referral code." },
        { status: 400 }
      );
    }

    const trimmedCode = code.trim();

    if (!isValidReferralCode(trimmedCode)) {
      return NextResponse.json(
        { success: false, error: "Invalid referral code format. Must be at least 6 alphanumeric characters or hyphens." },
        { status: 400 }
      );
    }

    // Use a transaction to atomically find referrer and update user,
    // preventing race conditions with concurrent referral applications.
    const result = await prisma.$transaction(async (tx) => {
      // Find the user who owns this referral code
      const referrer = await tx.user.findUnique({
        where: { referralCode: trimmedCode },
      });

      if (!referrer) {
        throw new ReferralError("Referral code not found.", 404);
      }

      // Prevent self-referral
      if (referrer.id === user.id) {
        throw new ReferralError("You cannot use your own referral code.", 400);
      }

      // Check if user already has a referrer
      const currentUser = await tx.user.findUnique({
        where: { id: user.id },
        select: { referredBy: true },
      });

      if (currentUser?.referredBy) {
        throw new ReferralError("You have already applied a referral code.", 400);
      }

      // Update the current user's referredBy field
      await tx.user.update({
        where: { id: user.id },
        data: { referredBy: referrer.id },
      });

      return { success: true };
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ReferralError) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: err.status }
      );
    }
    console.error("Referral apply error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to apply referral code." },
      { status: 500 }
    );
  }
}

class ReferralError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ReferralError";
  }
}
