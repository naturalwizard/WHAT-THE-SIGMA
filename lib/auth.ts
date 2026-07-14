import { PrismaAdapter } from "@next-auth/prisma-adapter";
import type { Role, User } from "@prisma/client";
import bcrypt from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import EmailProvider from "next-auth/providers/email";
import { redirect } from "next/navigation";
import { prisma } from "./db";
import { sendEmail } from "./email";
import { magicLinkEmail } from "./email/templates";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/signin",
    verifyRequest: "/verify-request",
    error: "/signin",
  },
  providers: [
    CredentialsProvider({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
    EmailProvider({
      from: process.env.EMAIL_FROM ?? "MainStreet Handoff <hello@localhost>",
      maxAge: 24 * 60 * 60,
      async sendVerificationRequest({ identifier, url }) {
        await sendEmail(magicLinkEmail(identifier, url));
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: Role }).role ?? token.role;
      }
      if (!token.role && token.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email },
          select: { id: true, role: true },
        });
        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) ?? token.sub ?? "";
        session.user.role = (token.role as Role) ?? "BUYER";
      }
      return session;
    },
  },
};

export function getSession() {
  return getServerSession(authOptions);
}

/**
 * Loads the signed-in user fresh from the database (authoritative role,
 * so role changes like "buyer becomes seller" apply immediately).
 */
export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  const id = session?.user?.id;
  const email = session?.user?.email;
  if (!id && !email) return null;
  return prisma.user.findFirst({
    where: id ? { id } : { email: email! },
  });
}

/** Redirects to sign-in when logged out, or dashboard when the role doesn't match. */
export async function requireUser(...roles: Role[]): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/signin");
  if (roles.length > 0 && !roles.includes(user.role)) redirect("/dashboard");
  return user;
}
