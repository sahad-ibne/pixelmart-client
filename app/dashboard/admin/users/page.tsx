"use client"

import React, { useEffect, useMemo, useState } from "react"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { toast } from "react-toastify"
import {
  Ban,
  CheckCircle2,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

type RoleType = "buyer" | "seller" | "admin"
type StatusType = "active" | "blocked"

interface AdminUserRow {
  _id: string
  name: string
  email: string
  role: RoleType
  accountStatus: StatusType
  createdAt: string | null
  emailVerified?: boolean
  image?: string | null
}

const ALLOWED_ROLES: RoleType[] = ["buyer", "seller", "admin"]

export default function AdminUsersPage() {
  const { data: session } = authClient.useSession()

  const adminUser = {
    name: session?.user?.name || "Admin",
    email: session?.user?.email || "admin@pixelmart.local",
    role: "admin" as const,
    image: session?.user?.image || undefined,
  }

  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState<"All" | RoleType>("All")
  const [statusFilter, setStatusFilter] = useState<"All" | StatusType>("All")
  const [busyId, setBusyId] = useState<string | null>(null)
  const [selectedUser, setSelectedUser] = useState<AdminUserRow | null>(null)

  const loadUsers = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    try {
      const res = await authenticatedFetch(`${API_URL}/admin/users`, {
        credentials: "include",
        cache: "no-store",
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to load users.")
      }
      setUsers(Array.isArray(json?.data) ? json.data : [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load users.")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    loadUsers(false)
  }, [])

  const activeAdminCount = useMemo(
    () =>
      users.filter((u) => u.role === "admin" && u.accountStatus === "active")
        .length,
    [users]
  )

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesRole = roleFilter === "All" ? true : u.role === roleFilter
      const matchesStatus =
        statusFilter === "All" ? true : u.accountStatus === statusFilter
      const q = search.trim().toLowerCase()
      const matchesSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      return matchesRole && matchesStatus && matchesSearch
    })
  }, [users, roleFilter, statusFilter, search])

  const handleRoleChange = async (
    userRow: AdminUserRow,
    nextRole: RoleType
  ) => {
    if (nextRole === userRow.role) return

    if (
      userRow.role === "admin" &&
      nextRole !== "admin" &&
      userRow.accountStatus === "active" &&
      activeAdminCount <= 1
    ) {
      toast.warning("Cannot demote the only active Admin account.")
      return
    }

    setBusyId(userRow._id)
    try {
      const res = await authenticatedFetch(
        `${API_URL}/admin/users/${userRow._id}/role`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ role: nextRole }),
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to update role.")
      }

      setUsers((prev) =>
        prev.map((u) => (u._id === userRow._id ? { ...u, role: nextRole } : u))
      )
      if (selectedUser?._id === userRow._id) {
        setSelectedUser((prev) => (prev ? { ...prev, role: nextRole } : null))
      }
      toast.success(`Role updated to ${nextRole}.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update role.")
    } finally {
      setBusyId(null)
    }
  }

  const handleToggleBlock = async (userRow: AdminUserRow) => {
    const nextStatus: StatusType =
      userRow.accountStatus === "blocked" ? "active" : "blocked"

    if (
      nextStatus === "blocked" &&
      userRow.role === "admin" &&
      userRow.accountStatus === "active" &&
      activeAdminCount <= 1
    ) {
      toast.warning("Cannot block the only active Admin account.")
      return
    }

    setBusyId(userRow._id)
    try {
      const res = await authenticatedFetch(
        `${API_URL}/admin/users/${userRow._id}/status`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ accountStatus: nextStatus }),
        }
      )
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to update status.")
      }

      setUsers((prev) =>
        prev.map((u) =>
          u._id === userRow._id ? { ...u, accountStatus: nextStatus } : u
        )
      )
      if (selectedUser?._id === userRow._id) {
        setSelectedUser((prev) =>
          prev ? { ...prev, accountStatus: nextStatus } : null
        )
      }
      toast.success(
        nextStatus === "blocked" ? "User blocked." : "User unblocked."
      )
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update status."
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <DashboardShell
      user={adminUser}
      title="User Management"
      subtitle="Manage roles, inspect accounts, and enforce access restrictions"
      headerAction={
        <button
          type="button"
          onClick={() => loadUsers(true)}
          disabled={refreshing}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      }
    >
      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(["All", "buyer", "seller", "admin"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                roleFilter === r
                  ? "bg-[#0b3b42] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {r === "All" ? "All Roles" : r}
            </button>
          ))}

          <span className="mx-1 hidden h-4 w-px bg-slate-200 sm:inline-block" />

          {(["All", "active", "blocked"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? "bg-slate-800 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {st === "All" ? "All Status" : st}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-8 text-xs outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
            <p className="mt-2 text-xs font-medium">Loading users...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            No registered users match your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Account Status</th>
                  <th className="px-4 py-3">Registration Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((row) => {
                  const isLastActiveAdmin =
                    row.role === "admin" &&
                    row.accountStatus === "active" &&
                    activeAdminCount <= 1
                  const isBusy = busyId === row._id

                  return (
                    <tr key={row._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {row.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{row.email}</td>
                      <td className="px-4 py-3">
                        <select
                          value={row.role}
                          disabled={isBusy}
                          onChange={(e) =>
                            handleRoleChange(row, e.target.value as RoleType)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 capitalize outline-none focus:border-[#0b3b42] disabled:opacity-50"
                        >
                          {ALLOWED_ROLES.map((roleOpt) => (
                            <option
                              key={roleOpt}
                              value={roleOpt}
                              disabled={
                                isLastActiveAdmin && roleOpt !== "admin"
                              }
                            >
                              {roleOpt}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        {row.accountStatus === "blocked" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                            <Ban className="h-3 w-3" />
                            Blocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Active
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {row.createdAt
                          ? new Date(row.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              }
                            )
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedUser(row)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </button>

                          {row.accountStatus === "blocked" ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleBlock(row)}
                              className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Unblock
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy || isLastActiveAdmin}
                              title={
                                isLastActiveAdmin
                                  ? "Cannot block the only active Admin"
                                  : undefined
                              }
                              onClick={() => handleToggleBlock(row)}
                              className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Block
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">User Details</h3>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">Name</dt>
                <dd className="font-semibold text-slate-900">
                  {selectedUser.name}
                </dd>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-semibold text-slate-900">
                  {selectedUser.email}
                </dd>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">Role</dt>
                <dd className="font-semibold text-slate-900 capitalize">
                  {selectedUser.role}
                </dd>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">Account Status</dt>
                <dd className="font-semibold text-slate-900 capitalize">
                  {selectedUser.accountStatus}
                </dd>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">User ID</dt>
                <dd className="font-mono text-[11px] text-slate-600">
                  {selectedUser._id}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-[11px] text-amber-800">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                The last active Admin account cannot be demoted or blocked.
              </span>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
