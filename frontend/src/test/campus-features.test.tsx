import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LoginPage } from "@/components/campus/login-page";
import { OpportunitiesPage, UpdatesPage } from "@/components/campus/pages";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useNavigate: () => navigate,
}));

vi.mock("@/components/campus/shell", () => ({
  CampusShell: ({ children }: { children: ReactNode }) => <>{children}</>,
  Modal: () => null,
  useCampusAccount: () => ({
    saved: [],
    connected: [],
    student: null,
    toggle: vi.fn(),
  }),
}));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  navigate.mockClear();
});

describe("Campus information pages", () => {
  it("links verified college information and clearly distinguishes resources from live listings", () => {
    const { container, unmount } = render(<UpdatesPage />);

    expect(screen.getByText("Supplementary Exam Timetable & Viva Schedule")).toBeVisible();
    expect(container.querySelector(".content-card")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /view official notice/i })).toHaveAttribute(
      "href",
      "https://www.pce.ac.in/students/announcements/exams/supplementary-exam-timetable-viva-schedule/",
    );

    unmount();
    const opportunities = render(<OpportunitiesPage />);

    expect(screen.getByText("PCE Training & Placement Resources")).toBeVisible();
    expect(
      screen.getByText("No verified active internship or scholarship listings are connected yet."),
    ).toBeVisible();
    expect(opportunities.container.querySelector(".content-card")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open placement resources/i })).toHaveAttribute(
      "href",
      "https://tpc.pce.ac.in/placements",
    );
  });
});

describe("CampusSync authentication screens", () => {
  it("offers one sign-in option, account creation, password recovery, and Google", () => {
    render(<LoginPage />);

    expect(screen.getByRole("button", { name: "Sign in" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Log in" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create Account" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Forgot Password?" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  });

  it("shows email and password fields on the sign-in screen", () => {
    render(<LoginPage />);
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByLabelText("Email address")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Sign In" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Forgot Password?" })).toBeVisible();
  });

  it("asks new students for name, college, email, and matching passwords", () => {
    render(<LoginPage />);
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));

    expect(screen.getByLabelText("Full name")).toBeRequired();
    expect(screen.getByLabelText("College name")).toBeRequired();
    expect(screen.getByLabelText("Email address")).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("Password")).toHaveAttribute("minLength", "12");
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Create Account" })).toBeVisible();
  });

  it("shows the password reset flow from the login options", () => {
    render(<LoginPage />);
    fireEvent.click(screen.getByRole("button", { name: "Forgot Password?" }));

    expect(screen.getByRole("heading", { name: "Forgot your password?" })).toBeVisible();
    expect(screen.getByLabelText("Email address")).toHaveAttribute("type", "email");
    expect(screen.getByRole("button", { name: "Send reset code" })).toBeVisible();
  });
});
