import type { Metadata } from "next";
import { setUserRole } from "@/actions/admin";
import { Flash } from "@/components/flash";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Admin - users" };
export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: { error?: string };
}) {
  const admin = await requireUser("ADMIN");
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      _count: { select: { listings: true, ndas: true, loisAsBuyer: true, payments: true } },
    },
  });

  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold">Users</h1>
      <div className="mt-4">
        <Flash error={searchParams.error} />
      </div>

      <div className="mt-6 rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Listings</TableHead>
              <TableHead>NDAs</TableHead>
              <TableHead>Offers</TableHead>
              <TableHead>Payments</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Change role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  <span className="block font-semibold">{user.name ?? "—"}</span>
                  <span className="text-sm text-muted-foreground">{user.email}</span>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      user.role === "ADMIN"
                        ? "destructive"
                        : user.role === "SELLER"
                          ? "default"
                          : "secondary"
                    }
                  >
                    {user.role.toLowerCase()}
                  </Badge>
                </TableCell>
                <TableCell>{user._count.listings}</TableCell>
                <TableCell>{user._count.ndas}</TableCell>
                <TableCell>{user._count.loisAsBuyer}</TableCell>
                <TableCell>{user._count.payments}</TableCell>
                <TableCell>{formatDate(user.createdAt)}</TableCell>
                <TableCell>
                  {user.id !== admin.id && (
                    <div className="flex gap-1">
                      {(["BUYER", "SELLER", "ADMIN"] as const)
                        .filter((r) => r !== user.role)
                        .map((role) => (
                          <form key={role} action={setUserRole.bind(null, user.id, role)}>
                            <Button type="submit" size="sm" variant="ghost">
                              → {role.toLowerCase()}
                            </Button>
                          </form>
                        ))}
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
