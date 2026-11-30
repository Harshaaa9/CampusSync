import type { ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Dashboard, UpdatesPage } from "@/components/campus/pages";
import { CampusShell } from "@/components/campus/shell";

const { campusApi, completeCognitoSignIn } = vi.hoisted(() => ({
  campusApi: vi.fn(),
  completeCognitoSignIn: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
  useNavigate: () => vi.fn(),
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string } }) => unknown;
  }) => select({ location: { pathname: "/updates" } }),
}));

vi.mock("@/lib/campus-api", () => ({
  campusApi,
  completeCognitoSignIn,
  signOutOfCognito: vi.fn(),
}));

beforeEach(() => {
  completeCognitoSignIn.mockResolvedValue({ sub: "student-1", name: "Test Student" });
  campusApi.mockImplementation((path: string) => {
    if (path === "/me/profile") return Promise.reject(new Error("Failed to fetch"));
    if (path === "/me/bookmarks") return Promise.resolve({ bookmarks: [] });
    if (path === "/me/connections") return Promise.resolve({ connections: [] });
    return Promise.reject(new Error(`Unexpected API path: ${path}`));
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("CampusShell profile loading", () => {
  it("renders the dashboard when the profile API is unavailable", async () => {
    render(<Dashboard />);

    expect(await screen.findByRole("heading", { name: "Welcome, Test Student" })).toBeVisible();
    expect(
      await screen.findByText("Your student profile could not be loaded: Failed to fetch"),
    ).toBeVisible();
  });

  it("renders college updates when the profile API is unavailable", async () => {
    render(<UpdatesPage />);

    expect(await screen.findByText("Supplementary Exam Timetable & Viva Schedule")).toBeVisible();
    expect(
      await screen.findByText("Your student profile could not be loaded: Failed to fetch"),
    ).toBeVisible();
  });

  it("continues profile setup when a successful profile response has no college", async () => {
    campusApi.mockImplementation((path: string) => {
      if (path === "/me/profile") return Promise.resolve({ profile: null });
      if (path === "/me/bookmarks") return Promise.resolve({ bookmarks: [] });
      if (path === "/me/connections") return Promise.resolve({ connections: [] });
      return Promise.reject(new Error(`Unexpected API path: ${path}`));
    });

    render(
      <CampusShell>
        <h1>Profile-dependent page</h1>
      </CampusShell>,
    );

    expect(
      await screen.findByRole("heading", { name: "Tell us about your college" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("heading", { name: "Profile-dependent page" }),
    ).not.toBeInTheDocument();
  });
});
