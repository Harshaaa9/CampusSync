import { useEffect, useState, createContext, useContext, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Megaphone,
  Sparkles,
  Users,
  BriefcaseBusiness,
  Clock3,
  Map,
  GraduationCap,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  ChevronDown,
  ArrowUpRight,
  Heart,
  X,
  Check,
  Bookmark,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StudentProfileSetup } from "@/components/campus/student-profile-setup";
import {
  completeCognitoSignIn,
  campusApi,
  signOutOfCognito,
  type SignedInStudent,
} from "@/lib/campus-api";

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

export const navigation = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/updates", label: "College Updates", icon: Megaphone },
  { to: "/notice-helper", label: "AI Notice Helper", icon: Sparkles },
  { to: "/people", label: "Find Your People", icon: Users },
  { to: "/opportunities", label: "Opportunities", icon: BriefcaseBusiness },
  { to: "/free-time", label: "Free-Time Match", icon: Clock3 },
  { to: "/guide", label: "My Campus Guide", icon: Map },
] as const;
type CampusAccountState = {
  saved: string[];
  connected: string[];
  student: SignedInStudent | null;
  toggle: (kind: "saved" | "connected", id: string, contentKind?: "notice" | "opportunity") => void;
};
const CampusAccountContext = createContext<CampusAccountState>({
  saved: [],
  connected: [],
  student: null,
  toggle: () => {},
});
export const useCampusAccount = () => useContext(CampusAccountContext);
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={close}>
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-semibold">{title}</h2>
          <Button variant="ghost" size="icon" aria-label="Close dialog" onClick={close}>
            <X />
          </Button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function CampusShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [dialog, setDialog] = useState("");
  const [search, setSearch] = useState("");
  const [signedInStudent, setSignedInStudent] = useState<SignedInStudent | null>(null);
  const [authStatus, setAuthStatus] = useState<"checking" | "signed-in" | "signed-out">("checking");
  const [profileStatus, setProfileStatus] = useState<
    "unknown" | "checking" | "needs-setup" | "ready" | "error"
  >("unknown");
  const [profileRetry, setProfileRetry] = useState(0);
  const [studentCollege, setStudentCollege] = useState("");
  const [profileError, setProfileError] = useState("");
  const [authError, setAuthError] = useState("");
  const [state, setState] = useState({
    saved: [] as string[],
    connected: [] as string[],
  });
  const [apiError, setApiError] = useState("");
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const current = navigation.find((n) => n.to === path);
  useEffect(() => {
    let active = true;
    completeCognitoSignIn()
      .then((student) => {
        if (!active) return;
        setSignedInStudent(student);
        setAuthStatus(student ? "signed-in" : "signed-out");
      })
      .catch((error: unknown) => {
        if (active) {
          setAuthError(error instanceof Error ? error.message : "Sign-in could not be completed.");
          setAuthStatus("signed-out");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authStatus === "signed-out" && path !== "/login") {
      void navigate({ to: "/login", replace: true });
    }
  }, [authStatus, navigate, path]);

  useEffect(() => {
    if (!signedInStudent) {
      setProfileStatus("unknown");
      setStudentCollege("");
      setProfileError("");
      return;
    }

    let active = true;
    setProfileStatus("checking");
    campusApi<{ profile: { college?: string } | null }>("/me/profile")
      .then(({ profile }) => {
        if (!active) return;
        const college = profile?.college?.trim() ?? "";
        setStudentCollege(college);
        setProfileStatus(college ? "ready" : "needs-setup");
        setProfileError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setProfileError(
          error instanceof Error ? error.message : "Your student profile could not be loaded.",
        );
        setProfileStatus("error");
      });
    return () => {
      active = false;
    };
  }, [signedInStudent, profileRetry]);

  useEffect(() => {
    let active = true;
    if (!signedInStudent) return;
    Promise.all([
      campusApi<{ bookmarks: { itemId: string }[] }>("/me/bookmarks"),
      campusApi<{ connections: { targetId: string }[] }>("/me/connections"),
    ])
      .then(([bookmarks, connections]) => {
        if (!active) return;
        setState({
          saved: bookmarks.bookmarks.map((item) => item.itemId),
          connected: connections.connections.map((item) => item.targetId),
        });
        setApiError("");
      })
      .catch((error: unknown) => {
        if (active) {
          setApiError(error instanceof Error ? error.message : "Could not load your saved data.");
        }
      });
    return () => {
      active = false;
    };
  }, [signedInStudent]);

  const handleSignOut = () => {
    setSignedInStudent(null);
    setAuthStatus("signed-out");
    signOutOfCognito();
  };

  const searchItems = navigation.filter((item) =>
    item.label.toLowerCase().includes(search.toLowerCase()),
  );

  if (authStatus !== "signed-in") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-sm space-y-3 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap aria-hidden="true" size={26} />
          </div>
          <p className="text-sm text-muted-foreground" role="status">
            {authStatus === "checking" ? "Checking your sign-in..." : "Taking you to sign in..."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <CampusAccountContext.Provider
      value={{
        ...state,
        student: signedInStudent,
        toggle: (kind, id, contentKind) => {
          const isCurrentlySelected = state[kind].includes(id);
          const updateState = () =>
            setState((currentState) => ({
              ...currentState,
              [kind]: isCurrentlySelected
                ? currentState[kind].filter((item) => item !== id)
                : [...currentState[kind], id],
            }));
          if (!signedInStudent) {
            setApiError("Sign in is required to save this change.");
            return;
          }
          if (kind === "saved" && !contentKind) {
            setApiError("The saved item type is missing.");
            return;
          }
          const path =
            kind === "saved"
              ? isCurrentlySelected
                ? `/me/bookmarks/${contentKind}/${encodeURIComponent(id)}`
                : "/me/bookmarks"
              : `/me/connections/${encodeURIComponent(id)}`;
          campusApi(path, {
            method: isCurrentlySelected ? "DELETE" : "POST",
            ...(isCurrentlySelected || kind !== "saved"
              ? {}
              : { body: JSON.stringify({ kind: contentKind, itemId: id }) }),
          })
            .then(updateState)
            .then(() => setApiError(""))
            .catch((error: unknown) =>
              setApiError(
                error instanceof Error ? error.message : "The change could not be saved.",
              ),
            );
        },
      }}
    >
      <div className={`app-shell ${collapsed ? "is-collapsed" : ""}`}>
        {mobile && <div className="mobile-scrim" onClick={() => setMobile(false)} />}
        <aside className={`campus-sidebar ${mobile ? "is-open" : ""}`}>
          <Link to="/" className="brand" onClick={() => setMobile(false)}>
            <span className="brand-symbol">
              <GraduationCap size={25} />
            </span>
            <span className="sidebar-label">
              Campus<span className="brand-sync">Sync</span>
              <small>Your campus, connected.</small>
            </span>
          </Link>
          <div className="campus-picker sidebar-label">
            <span className="campus-avatar">
              <GraduationCap size={18} />
            </span>
            <div>
              <strong>{studentCollege || "College profile"}</strong>
              <small>Your student workspace</small>
            </div>
            <ChevronDown size={14} />
          </div>
          <p className="nav-eyebrow sidebar-label">YOUR CAMPUS</p>
          <nav>
            {navigation.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setMobile(false)}
                className={`nav-item ${path === n.to ? "active" : ""}`}
                title={n.label}
              >
                <n.icon size={19} />
                <span className="sidebar-label">{n.label}</span>
                {n.to === "/notice-helper" && <span className="new-label sidebar-label">NEW</span>}
              </Link>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="mission sidebar-label">
              <Heart size={20} />
              <strong>Nobody Left Behind.</strong>
              <p>
                A place for you.
                <br />A little help along the way.
              </p>
              <Link to="/people">
                Find your community <ArrowUpRight size={14} />
              </Link>
            </div>
            <div className="sidebar-profile">
              <span className="avatar tone-lavender">
                {initials(signedInStudent?.name ?? "Student")}
              </span>
              <div className="sidebar-label">
                <strong>{signedInStudent?.name ?? "Student"}</strong>
                <small>Signed-in student</small>
              </div>
              <Button
                variant="ghost"
                size="icon"
                title="Student profile"
                aria-label="Student profile"
                onClick={() => setDialog("profile")}
              >
                <ChevronDown />
              </Button>
            </div>
          </div>
        </aside>
        <div className="main-shell">
          <header className="app-header">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="desktop-collapse"
                aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
                onClick={() => setCollapsed(!collapsed)}
              >
                {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="mobile-menu"
                aria-label="Open navigation"
                onClick={() => setMobile(!mobile)}
              >
                <PanelLeftOpen />
              </Button>
              <span className="header-breadcrumb">
                Your workspace <span>/</span> <strong>{current?.label ?? "Dashboard"}</strong>
              </span>
            </div>
            <div className="header-tools">
              <Button variant="ghost" className="global-search" onClick={() => setDialog("search")}>
                <Search />
                <span>Search campus sections...</span>
                <kbd>⌘ K</kbd>
              </Button>
              <Button variant="ghost" onClick={handleSignOut}>
                Sign out
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="notification-button"
                aria-label="View notifications"
                onClick={() => setDialog("notifications")}
              >
                <Bell />
                <i />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open profile"
                onClick={() => setDialog("profile")}
              >
                <span className="avatar tone-lavender">
                  {initials(signedInStudent?.name ?? "Student")}
                </span>
              </Button>
            </div>
          </header>
          <main className="page-content">
            {authError && (
              <p className="info-note" role="alert">
                {authError}
              </p>
            )}
            {apiError && (
              <p className="info-note" role="alert">
                {apiError}
              </p>
            )}
            {signedInStudent && profileStatus !== "ready" ? (
              profileStatus === "needs-setup" ? (
                <StudentProfileSetup
                  student={signedInStudent}
                  onComplete={(college) => {
                    setStudentCollege(college);
                    setProfileStatus("ready");
                  }}
                />
              ) : profileStatus === "error" ? (
                <section
                  className="mx-auto w-full max-w-xl rounded-2xl border bg-card p-6"
                  role="alert"
                >
                  <h1 className="text-xl font-semibold">We couldn’t load your student profile</h1>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{profileError}</p>
                  <Button
                    className="mt-5"
                    onClick={() => setProfileRetry((attempt) => attempt + 1)}
                  >
                    Try again
                  </Button>
                </section>
              ) : (
                <p
                  className="rounded-lg border bg-card p-5 text-sm text-muted-foreground"
                  role="status"
                >
                  Checking your student profile...
                </p>
              )
            ) : (
              children
            )}
            <footer className="page-footer">
              <span>
                <GraduationCap size={14} /> CampusSync <span>·</span> Your College. Your People.
                Your Opportunities.
              </span>
              <span>
                Made for every kind of student <Heart size={13} />
              </span>
            </footer>
          </main>
        </div>
        {dialog === "search" && (
          <Modal title="Search your campus" close={() => setDialog("")}>
            <label className="search-input mt-5">
              <Search size={18} />
              <input
                autoFocus
                placeholder="Search sections..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <div className="search-results">
              {searchItems.slice(0, 8).map((n) => (
                <Link key={n.to} to={n.to} onClick={() => setDialog("")}>
                  {n.label}
                  <ArrowUpRight size={16} />
                </Link>
              ))}
              {!searchItems.length && <p>No sections match your search.</p>}
            </div>
          </Modal>
        )}
        {dialog === "notifications" && (
          <Modal title="Campus notifications" close={() => setDialog("")}>
            <p className="text-sm text-muted-foreground mt-2 mb-5">
              You’re all caught up. New campus notifications will appear here.
            </p>
          </Modal>
        )}
        {dialog === "profile" && (
          <Modal title="Your student profile" close={() => setDialog("")}>
            <div className="profile-summary">
              <span className="avatar large tone-lavender">
                {initials(signedInStudent?.name ?? "Student")}
              </span>
              <h3>{signedInStudent?.name ?? "Student"}</h3>
              {signedInStudent?.email && <p>{signedInStudent.email}</p>}
              <p>{studentCollege}</p>
            </div>
            <div className="profile-counts">
              <span>
                <Bookmark size={18} /> {state.saved.length} saved
              </span>
              <span>
                <Users size={18} /> {state.connected.length} connections
              </span>
            </div>
            <p className="info-note mt-5">
              Your saved items and connections are stored with your CampusSync account.
            </p>
          </Modal>
        )}
      </div>
    </CampusAccountContext.Provider>
  );
}
