// app/api/auth/me/route.ts

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithDb } from "@/lib/auth";

export async function GET(request: NextRequest) {
  // Use getCurrentUserWithDb directly with select to avoid union type narrowing issues
  const user = await getCurrentUserWithDb(request, {
    id: true,
    email: true,
    name: true,
    plan: true,
    razorpayCustomerId: true,
    referralCode: true,
  });

  if (!user) {
    return NextResponse.json({ error: "Unauthorized. Please log in." }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      plan: user.plan,
      razorpayCustomerId: user.razorpayCustomerId,
      referralCode: user.referralCode,
    },
  });
}