import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Megaphone,
  Sparkles,
  Users,
  BriefcaseBusiness,
  MapPin,
  Check,
  Search,
  GraduationCap,
  FileText,
  CircleCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CampusShell, Modal, useCampusAccount } from "./shell";
import { weekDays, weekHours, slotKey, formatHour } from "@/lib/campus-data";
import { campusApi } from "@/lib/campus-api";
export const campusImage = "/campus.svg";
type NoticeResult = {
  summary: string;
  dates: string[];
  requirements: string[];
  audience: string[];
  documents: string[];
  actions: string[];
};
const featuredCollegeUpdate = {
  title: "Supplementary Exam Timetable & Viva Schedule",
  category: "Examination",
  date: "December 2026",
  source: "Pillai College of Engineering",
  summary:
    "The B.Tech. Supplementary 2026–2027 examination timetable is available, with links organized by semester and department. Check the official page for the timetable that applies to you.",
  url: "https://www.pce.ac.in/students/announcements/exams/supplementary-exam-timetable-viva-schedule/",
};
const collegeUpdates = [featuredCollegeUpdate];
const placementResource = {
  title: "PCE Training & Placement Resources",
  category: "Career resources",
  source: "Training & Placement Committee, PCE",
  summary:
    "Explore PCE's official placement information and recruiter resources. Contact the committee to confirm current internships or openings; this page does not verify a specific active vacancy.",
  url: "https://tpc.pce.ac.in/placements",
};
export function PageHeading({ title, subtitle }: { title: string; subtitle: string }) {
  const [formattedDate, setFormattedDate] = useState("");

  useEffect(() => {
    const today = new Date();
    setFormattedDate(
      today.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    );
  }, []);

  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <span className="heading-date">
        <CalendarDays size={15} /> {formattedDate || "Loading date..."}
      </span>
    </div>
  );
}
function SectionHeading({
  title,
  to,
  label = "View all",
  icon: Icon,
}: {
  title: string;
  to: "/" | "/updates" | "/opportunities" | "/people" | "/free-time";
  label?: string;
  icon?: typeof CalendarDays;
}) {
  return (
    <div className="section-heading">
      <h2>
        {Icon && <Icon />}
        {title}
      </h2>
      <Link to={to}>
        {label}
        <ArrowRight size={12} />
      </Link>
    </div>
  );
}
export function Dashboard() {
  return (
    <CampusShell>
      <DashboardBody />
    </CampusShell>
  );
}
function DashboardBody() {
  const { student } = useCampusAccount();
  const actions = [
    {
      label: "College updates",
      value: "View updates",
      note: "Announcements from your campus",
      icon: Megaphone,
      tone: "lavender",
      to: "/updates" as const,
    },
    {
      label: "Find your people",
      value: "Meet students",
      note: "Connect with discoverable profiles",
      icon: Users,
      tone: "blue",
      to: "/people" as const,
    },
    {
      label: "Opportunities",
      value: "Explore",
      note: "Campus opportunities",
      icon: BriefcaseBusiness,
      tone: "green",
      to: "/opportunities" as const,
    },
    {
      label: "Free-time match",
      value: "Find a match",
      note: "Compare shared availability",
      icon: Clock3,
      tone: "amber",
      to: "/free-time" as const,
    },
  ];
  return (
    <>
      <PageHeading
        title={`Welcome, ${student?.name ?? "student"}`}
        subtitle="Your campus information and student connections in one place."
      />
      <section className="welcome-banner">
        <img src={campusImage} alt="Illustration of a welcoming university campus courtyard" />
        <div className="welcome-copy">
          <span className="eyebrow">
            <Sparkles size={12} /> YOUR CAMPUS. YOUR POSSIBILITIES.
          </span>
          <h2>Your campus, connected.</h2>
          <p>Explore college updates, student connections, and campus resources.</p>
          <Button asChild>
            <Link to="/people">
              Find your people <ArrowRight />
            </Link>
          </Button>
        </div>
        <span className="welcome-caption">A little connection goes a long way.</span>
      </section>
      <div className="stats-grid">
        {actions.map((s) => (
          <Link key={s.label} to={s.to} className="stat-card">
            <span className={`icon-tile tone-${s.tone}`}>
              <s.icon size={19} />
            </span>
            <div>
              <h3>{s.label}</h3>
              <strong>{s.value}</strong>
              <small>{s.note}</small>
            </div>
            <ArrowUpRight size={14} className="stat-arrow" />
          </Link>
        ))}
      </div>
      <div className="dashboard-columns">
        <section>
          <SectionHeading
            title="Your schedule"
            to="/free-time"
            label="Free-time match"
            icon={CalendarDays}
          />
          <div className="panel">
            <div className="empty-state">Your timetable hasn’t been connected yet.</div>
          </div>
        </section>
        <section>
          <SectionHeading title="The campus buzz" to="/updates" icon={Megaphone} />
          <div className="panel">
            <span className="tag tone-lavender">{featuredCollegeUpdate.category}</span>
            <h3 className="mt-3">{featuredCollegeUpdate.title}</h3>
            <p className="mt-2">{featuredCollegeUpdate.summary}</p>
            <Link to="/updates" className="mt-3 inline-flex items-center gap-2 text-sm">
              View college updates <ArrowRight size={14} />
            </Link>
          </div>
        </section>
        <div className="dashboard-side">
          <section>
            <SectionHeading title="Connect with students" to="/people" label="" />
            <div className="free-panel">
              <span className="free-status">OPT-IN STUDENT DIRECTORY</span>
              <h3>Meet your campus community</h3>
              <p>Discover profiles shared by students at your college.</p>
              <Link to="/people">
                Browse student profiles <ArrowRight size={13} />
              </Link>
            </div>
          </section>
          <section className="quick-actions">
            <h2>A little help, one click away</h2>
            <Button asChild variant="outline">
              <Link to="/notice-helper">
                <Sparkles /> Make sense of a notice <ArrowUpRight className="ml-auto" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/guide">
                <MapPin /> Find your way around campus <ArrowUpRight className="ml-auto" />
              </Link>
            </Button>
          </section>
        </div>
      </div>
      <section className="events-section">
        <SectionHeading
          title="Campus events"
          to="/opportunities"
          label="Opportunities"
          icon={CalendarDays}
        />
        <div className="empty-state">No campus events are available yet.</div>
      </section>
      <section className="recommended-section">
        <SectionHeading
          title="Opportunities"
          to="/opportunities"
          label="Browse opportunities"
          icon={BriefcaseBusiness}
        />
        <div className="empty-state">No opportunities are available yet.</div>
      </section>
    </>
  );
}
function Filters({
  options,
  selected,
  setSelected,
  search,
  setSearch,
  placeholder,
}: {
  options: string[];
  selected: string;
  setSelected: (v: string) => void;
  search: string;
  setSearch: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="filter-bar">
      <div className="filter-tabs">
        {options.map((o) => (
          <Button
            key={o}
            variant={selected === o ? "default" : "ghost"}
            size="sm"
            onClick={() => setSelected(o)}
          >
            {o}
          </Button>
        ))}
      </div>
      <label className="search-input">
        <Search size={16} />
        <input
          aria-label={placeholder}
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
    </div>
  );
}
export function UpdatesPage() {
  return (
    <CampusShell>
      <UpdatesBody />
    </CampusShell>
  );
}
function UpdatesBody() {
  return (
    <>
      <PageHeading
        title="College Updates"
        subtitle="Announcements and information published by your college."
      />
      <div className="content-grid">
        {collegeUpdates.map((update) => (
          <article className="content-card" key={update.url}>
            <div className="notice-meta">
              <span className="tag tone-lavender">{update.category}</span>
              <span>{update.date}</span>
            </div>
            <h3>{update.title}</h3>
            <p>{update.summary}</p>
            <div className="card-actions">
              <small>{update.source} · Official source</small>
              <Button asChild variant="outline">
                <a href={update.url} target="_blank" rel="noreferrer">
                  View official notice <ArrowUpRight />
                </a>
              </Button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
export function NoticeHelperPage() {
  return (
    <CampusShell>
      <NoticeBody />
    </CampusShell>
  );
}
function NoticeBody() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<NoticeResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const simplifyNotice = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await campusApi<NoticeResult>("/ai/notice", {
        method: "POST",
        body: JSON.stringify({ notice: text }),
      });
      setResult(response);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The notice could not be simplified.",
      );
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <>
      <PageHeading
        title="AI Notice Helper"
        subtitle="Big notice. Simple next steps. A little less stress."
      />
      <span className="tag tone-amber">
        <Sparkles size={12} /> Amazon Bedrock
      </span>
      <div className="helper-grid">
        <section className="helper-panel">
          <h2>Let’s untangle that notice</h2>
          <p className="info-note mt-2">Paste a notice published by your college.</p>
          <label htmlFor="notice">Your college notice</label>
          <textarea
            id="notice"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setResult(null);
            }}
            minLength={20}
            maxLength={20_000}
            placeholder="Paste the complete notice here..."
          />
          <div className="flex justify-between items-center gap-3 mt-4">
            <Button
              disabled={text.trim().length < 20 || isLoading}
              onClick={() => void simplifyNotice()}
            >
              <Sparkles />
              {isLoading ? "Simplifying..." : "Simplify notice"}
            </Button>
          </div>
          {error && (
            <p className="info-note mt-3" role="alert">
              {error}
            </p>
          )}
          <p className="info-note mt-5">
            Bedrock can make mistakes. Remove personal details and verify dates and actions against
            the original notice.
          </p>
        </section>
        <section className="helper-panel">
          <div className="flex items-center justify-between gap-3">
            <h2>Your notice, simplified</h2>
            <span className="tag tone-lavender">AI explanation</span>
          </div>
          {!result ? (
            <div className="helper-empty">
              <span className="icon-tile tone-lavender">
                <Sparkles size={21} />
              </span>
              <h3>A little clarity is on its way</h3>
              <p>Your notice’s summary, dates, requirements, and next steps will appear here.</p>
            </div>
          ) : (
            <div className="helper-result">
              <h3>
                <FileText size={16} />
                At a glance
              </h3>
              <p>{result.summary}</p>
              <h3>
                <CalendarDays size={16} />
                Important dates
              </h3>
              {result.dates.length ? (
                <ul>
                  {result.dates.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              ) : (
                <p>No explicit dates detected. Check the original notice.</p>
              )}
              <h3>
                <GraduationCap size={16} />
                Requirements & eligibility
              </h3>
              {result.requirements.length ? (
                <ul>
                  {result.requirements.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              ) : (
                <p>No explicit requirements detected.</p>
              )}
              {result.audience.length > 0 && (
                <>
                  <h3>
                    <Users size={16} />
                    Who this affects
                  </h3>
                  <ul>
                    {result.audience.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </>
              )}
              {result.documents.length > 0 && (
                <>
                  <h3>
                    <FileText size={16} />
                    Documents mentioned
                  </h3>
                  <ul>
                    {result.documents.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </>
              )}
              <h3>
                <CircleCheck size={16} />
                Your next steps
              </h3>
              {result.actions.length ? (
                <ul>
                  {result.actions.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              ) : (
                <p>
                  Read the full notice and contact the issuing department if anything is unclear.
                </p>
              )}
              <Button
                variant="ghost"
                className="mt-4"
                onClick={() => {
                  setResult(null);
                  setText("");
                }}
              >
                Clear & start again
              </Button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
export function PeoplePage() {
  return (
    <CampusShell>
      <PeopleBody />
    </CampusShell>
  );
}
type StudentCard = {
  id: string;
  name: string;
  initials: string;
  course: string;
  college: string;
  bio: string;
  interests: string[];
  tone: string;
};
type StudentProfile = {
  userId: string;
  name: string;
  college: string;
  course: string;
  year: number;
  interests: string[];
  bio: string;
  discoverable: boolean;
};
function PeopleBody() {
  const [search, setSearch] = useState("");
  const [interest, setInterest] = useState("Everyone");
  const [person, setPerson] = useState<StudentCard | null>(null);
  const [studentProfiles, setStudentProfiles] = useState<StudentProfile[]>([]);
  const [myProfile, setMyProfile] = useState<StudentProfile | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: "",
    college: "",
    course: "",
    year: 1,
    interests: "",
    bio: "",
    discoverable: false,
  });
  const [profileError, setProfileError] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isLoadingProfiles, setIsLoadingProfiles] = useState(true);
  const account = useCampusAccount();
  useEffect(() => {
    if (!account.student) {
      setStudentProfiles([]);
      setMyProfile(null);
      setIsLoadingProfiles(false);
      return;
    }
    let active = true;
    setIsLoadingProfiles(true);
    Promise.all([
      campusApi<{ profile: StudentProfile | null }>("/me/profile"),
      campusApi<{ profiles: StudentProfile[] }>("/me/profiles"),
    ])
      .then(([own, visible]) => {
        if (!active) return;
        setMyProfile(own.profile);
        setStudentProfiles(visible.profiles);
        setProfileForm({
          name: own.profile?.name ?? account.student?.name ?? "",
          college: own.profile?.college ?? "",
          course: own.profile?.course ?? "",
          year: own.profile?.year ?? 1,
          interests: own.profile?.interests.join(", ") ?? "",
          bio: own.profile?.bio ?? "",
          discoverable: own.profile?.discoverable ?? false,
        });
        setProfileError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setProfileError(
          error instanceof Error ? error.message : "Could not load student profiles.",
        );
      })
      .finally(() => {
        if (active) setIsLoadingProfiles(false);
      });
    return () => {
      active = false;
    };
  }, [account.student]);
  const visibleStudents: StudentCard[] = studentProfiles.map((profile) => ({
    id: profile.userId,
    name: profile.name,
    college: profile.college,
    initials: profile.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? "")
      .join("")
      .toUpperCase(),
    course: `${profile.course} · Year ${profile.year}`,
    bio: profile.bio,
    interests: profile.interests,
    tone: "blue",
  }));
  const interestOptions = [
    "Everyone",
    ...new Set(studentProfiles.flatMap((profile) => profile.interests)),
  ];
  const filtered = visibleStudents.filter(
    (s) =>
      (interest === "Everyone" || s.interests.includes(interest)) &&
      `${s.name} ${s.college ?? ""} ${s.course} ${s.interests.join(" ")}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        title="Find Your People"
        subtitle="Start small. Say hello. You don’t have to do college alone."
      />
      <p className="info-note">
        Profiles appear here only when students choose to make them discoverable. Connections are
        saved to your account; no messages are sent.
      </p>
      {account.student && (
        <form
          className="content-card mb-6"
          onSubmit={(event) => {
            event.preventDefault();
            setIsSavingProfile(true);
            setProfileError("");
            void campusApi<{ profile: StudentProfile }>("/me/profile", {
              method: "PUT",
              body: JSON.stringify({
                ...profileForm,
                interests: profileForm.interests
                  .split(",")
                  .map((value) => value.trim())
                  .filter(Boolean),
              }),
            })
              .then(({ profile }) => {
                setMyProfile(profile);
                setProfileError("");
                return campusApi<{ profiles: StudentProfile[] }>("/me/profiles");
              })
              .then(({ profiles }) => setStudentProfiles(profiles))
              .catch((error: unknown) =>
                setProfileError(
                  error instanceof Error ? error.message : "Your profile could not be saved.",
                ),
              )
              .finally(() => setIsSavingProfile(false));
          }}
        >
          <h2 className="text-base font-semibold mb-3">Your student profile</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Name
              <input
                required
                maxLength={80}
                value={profileForm.name}
                onChange={(event) =>
                  setProfileForm((current) => ({ ...current, name: event.target.value }))
                }
              />
            </label>
            <label>
              College
              <input
                required
                maxLength={160}
                value={profileForm.college}
                onChange={(event) =>
                  setProfileForm((current) => ({ ...current, college: event.target.value }))
                }
              />
            </label>
            <label>
              Course
              <input
                required
                maxLength={120}
                value={profileForm.course}
                onChange={(event) =>
                  setProfileForm((current) => ({ ...current, course: event.target.value }))
                }
              />
            </label>
            <label>
              Year of study
              <input
                required
                type="number"
                min={1}
                max={10}
                value={profileForm.year}
                onChange={(event) =>
                  setProfileForm((current) => ({ ...current, year: Number(event.target.value) }))
                }
              />
            </label>
            <label>
              Interests (comma-separated)
              <input
                maxLength={400}
                value={profileForm.interests}
                onChange={(event) =>
                  setProfileForm((current) => ({ ...current, interests: event.target.value }))
                }
              />
            </label>
          </div>
          <label className="block mt-3">
            Short introduction
            <textarea
              maxLength={500}
              value={profileForm.bio}
              onChange={(event) =>
                setProfileForm((current) => ({ ...current, bio: event.target.value }))
              }
            />
          </label>
          <label className="flex items-center gap-2 mt-3">
            <input
              type="checkbox"
              checked={profileForm.discoverable}
              onChange={(event) =>
                setProfileForm((current) => ({ ...current, discoverable: event.target.checked }))
              }
            />
            Let other signed-in students discover my profile
          </label>
          <Button type="submit" className="mt-4" disabled={isSavingProfile}>
            {isSavingProfile
              ? "Saving profile..."
              : myProfile
                ? "Update profile"
                : "Create profile"}
          </Button>
          {profileError && (
            <p className="info-note mt-3" role="alert">
              {profileError}
            </p>
          )}
        </form>
      )}
      <Filters
        options={interestOptions}
        selected={interest}
        setSelected={setInterest}
        search={search}
        setSearch={setSearch}
        placeholder="Search names or interests..."
      />
      <div className="content-grid people-grid">
        {filtered.map((s) => (
          <article className="content-card" key={s.id}>
            <div className="person-top">
              <span className={`avatar large tone-${s.tone}`}>{s.initials}</span>
              <div>
                <h3>{s.name}</h3>
                <p>{s.course}</p>
                {s.college && <p>{s.college}</p>}
              </div>
            </div>
            <p className="person-bio">{s.bio}</p>
            <div className="interest-list">
              {s.interests.map((i) => (
                <span key={i}>{i}</span>
              ))}
            </div>
            <div className="card-actions">
              <small>Student profile</small>
              <Button
                variant={account.connected.includes(s.id) ? "secondary" : "outline"}
                onClick={() => setPerson(s)}
              >
                {account.connected.includes(s.id) ? <Check /> : <Users />}
                {account.connected.includes(s.id) ? "Connected" : "Connect"}
              </Button>
            </div>
          </article>
        ))}
        {isLoadingProfiles ? (
          <div className="empty-state" role="status">
            Loading student profiles...
          </div>
        ) : !filtered.length ? (
          <div className="empty-state">
            {profileError
              ? "Student profiles could not be loaded."
              : studentProfiles.length
                ? "No student profiles match your search."
                : "No students have made their profiles discoverable yet."}
          </div>
        ) : null}
      </div>
      {person && (
        <Modal
          title={
            account.connected.includes(person.id)
              ? `Connected with ${person.name}`
              : `Say hello to ${person.name}`
          }
          close={() => setPerson(null)}
        >
          <p className="text-sm leading-7 my-5">{person.bio}</p>
          <p className="info-note my-5">
            Your connection will be saved to your account. CampusSync does not send messages.
          </p>
          <Button
            onClick={() => {
              account.toggle("connected", person.id);
              setPerson(null);
            }}
          >
            {account.connected.includes(person.id) ? <Check /> : <Users />}
            {account.connected.includes(person.id) ? "Remove connection" : "Connect"}
          </Button>
        </Modal>
      )}
    </>
  );
}
export function OpportunitiesPage() {
  return (
    <CampusShell>
      <OpportunitiesBody />
    </CampusShell>
  );
}
function OpportunitiesBody() {
  return (
    <>
      <PageHeading
        title="Opportunities"
        subtitle="Find official placement and career resources from your college."
      />
      <div className="content-grid">
        <article className="content-card">
          <div className="notice-meta">
            <span className="tag tone-lavender">{placementResource.category}</span>
            <span>Official PCE resource</span>
          </div>
          <h3>{placementResource.title}</h3>
          <p>{placementResource.summary}</p>
          <div className="card-actions">
            <small>{placementResource.source}</small>
            <Button asChild variant="outline">
              <a href={placementResource.url} target="_blank" rel="noreferrer">
                Open placement resources <ArrowUpRight />
              </a>
            </Button>
          </div>
        </article>
        <div className="empty-state">
          No verified active internship or scholarship listings are connected yet.
        </div>
      </div>
    </>
  );
}
export function FreeTimePage() {
  return (
    <CampusShell>
      <FreeTimeBody />
    </CampusShell>
  );
}
function FreeTimeBody() {
  const account = useCampusAccount();
  const [mySlots, setMySlots] = useState<string[]>([]);
  const [matches, setMatches] = useState<{ id: string; name: string; shared: string[] }[]>([]);
  const [availabilityError, setAvailabilityError] = useState("");
  const [availabilityStatus, setAvailabilityStatus] = useState<
    "loading" | "ready" | "saving" | "error"
  >("loading");
  const [availabilityRetry, setAvailabilityRetry] = useState(0);
  const [formattedDate, setFormattedDate] = useState("");

  useEffect(() => {
    const today = new Date();
    setFormattedDate(
      today.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    );
  }, []);

  useEffect(() => {
    if (!account.student) return;
    let active = true;
    setAvailabilityStatus("loading");
    Promise.all([
      campusApi<{ slots: string[] }>("/me/availability"),
      campusApi<{
        matches: { profile: { userId: string; name: string }; sharedSlots: string[] }[];
      }>("/me/matches"),
    ])
      .then(([availability, response]) => {
        if (!active) return;
        setMySlots(availability.slots);
        setMatches(
          response.matches.map(({ profile, sharedSlots }) => ({
            id: profile.userId,
            name: profile.name,
            shared: sharedSlots,
          })),
        );
        setAvailabilityError("");
        setAvailabilityStatus("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setAvailabilityError(
          error instanceof Error ? error.message : "Could not load availability.",
        );
        setAvailabilityStatus("error");
      });
    return () => {
      active = false;
    };
  }, [account.student, availabilityRetry]);

  const saveAvailability = (slots: string[]) => {
    setAvailabilityStatus("saving");
    setAvailabilityError("");
    campusApi("/me/availability", {
      method: "PUT",
      body: JSON.stringify({ slots }),
    })
      .then(() =>
        campusApi<{
          matches: { profile: { userId: string; name: string }; sharedSlots: string[] }[];
        }>("/me/matches"),
      )
      .then(({ matches: nextMatches }) => {
        setMySlots(slots);
        setMatches(
          nextMatches.map(({ profile, sharedSlots }) => ({
            id: profile.userId,
            name: profile.name,
            shared: sharedSlots,
          })),
        );
        setAvailabilityStatus("ready");
      })
      .catch((error: unknown) => {
        setAvailabilityError(
          error instanceof Error ? error.message : "Availability could not be saved.",
        );
        setAvailabilityStatus("error");
      });
  };

  const toggleSlot = (key: string) =>
    saveAvailability(
      mySlots.includes(key) ? mySlots.filter((value) => value !== key) : [...mySlots, key],
    );

  return (
    <>
      <PageHeading
        title="Free-Time Match"
        subtitle="Share your available hours to find students with overlapping schedules."
      />
      <p className="info-note mb-5">
        {formattedDate ? `Today is ${formattedDate}. ` : ""}
        Only your saved availability and discoverable student profiles are used for matching.
      </p>
      <section className="content-card mb-6" aria-labelledby="week-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 id="week-heading" className="text-base font-semibold">
              My free hours this week
            </h2>
            <p className="text-sm">
              Select the hours you are available. Your choices are saved to your account.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={availabilityStatus !== "ready" || mySlots.length === 0}
            onClick={() => saveAvailability([])}
          >
            Clear all
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] border-separate border-spacing-1 text-xs">
            <thead>
              <tr>
                <th className="w-14" />
                {weekDays.map((day) => (
                  <th key={day} className="font-semibold py-1">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weekHours.map((hour) => (
                <tr key={hour}>
                  <th className="text-right pr-2 font-normal text-muted-foreground whitespace-nowrap">
                    {formatHour(hour)}
                  </th>
                  {weekDays.map((day) => {
                    const key = slotKey(day, hour);
                    const isFree = mySlots.includes(key);
                    return (
                      <td key={key}>
                        <button
                          type="button"
                          aria-pressed={isFree}
                          aria-label={`${day} ${formatHour(hour)} ${isFree ? "free" : "busy"}`}
                          disabled={availabilityStatus !== "ready"}
                          onClick={() => toggleSlot(key)}
                          className={`h-8 w-full rounded-md border text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                            isFree
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted/40 border-border text-muted-foreground hover:bg-muted"
                          }`}
                        >
                          {isFree ? "Free" : ""}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {availabilityStatus === "loading" && (
          <p className="info-note mt-3" role="status">
            Loading your availability...
          </p>
        )}
        {availabilityStatus === "saving" && (
          <p className="info-note mt-3" role="status">
            Saving your availability...
          </p>
        )}
        {availabilityError && (
          <div className="mt-3">
            <p className="info-note" role="alert">
              {availabilityError}
            </p>
            <Button
              className="mt-2"
              variant="outline"
              size="sm"
              onClick={() => setAvailabilityRetry((attempt) => attempt + 1)}
            >
              Try again
            </Button>
          </div>
        )}
        <h3 className="text-sm font-semibold mt-5 mb-2">
          Students free at the same time ({matches.length})
        </h3>
        <p className="info-note mb-3">
          Matches include only students who chose to make their profile discoverable.
        </p>
        {matches.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {matches.map((match) => (
              <li key={match.id} className="rounded-lg border p-3 text-sm">
                <strong>{match.name}</strong> ? {match.shared.length} shared hour
                {match.shared.length === 1 ? "" : "s"}
                <div className="text-xs text-muted-foreground mt-1">
                  {match.shared
                    .map((key) => {
                      const [day, hour] = key.split("-");
                      return `${day} ${formatHour(Number(hour))}`;
                    })
                    .join(" ? ")}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            {mySlots.length
              ? "No discoverable students currently share these hours."
              : "Select an hour when you are free to see potential matches."}
          </div>
        )}
      </section>
    </>
  );
}
export function GuidePage() {
  return (
    <CampusShell>
      <GuideBody />
    </CampusShell>
  );
}
function GuideBody() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerError, setAnswerError] = useState("");
  const [isAnswering, setIsAnswering] = useState(false);

  const askGuide = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsAnswering(true);
    setAnswer("");
    setAnswerError("");
    campusApi<{ answer: string }>("/ai/guide", {
      method: "POST",
      body: JSON.stringify({ question }),
    })
      .then((result) => setAnswer(result.answer))
      .catch((error: unknown) =>
        setAnswerError(
          error instanceof Error ? error.message : "The campus guide could not answer.",
        ),
      )
      .finally(() => setIsAnswering(false));
  };

  return (
    <>
      <PageHeading
        title="My Campus Guide"
        subtitle="Ask a question and get help from the connected campus guide."
      />
      <p className="info-note mb-5">
        AI answers may be incomplete. Confirm important details with your college.
      </p>
      <form className="helper-panel mb-6" onSubmit={askGuide}>
        <h2>Ask CampusSync</h2>
        <label htmlFor="guide-question" className="block mt-4">
          Your campus question
        </label>
        <textarea
          id="guide-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          minLength={3}
          maxLength={1000}
          required
          placeholder="Ask about campus services or where to get help..."
        />
        <Button type="submit" className="mt-3" disabled={!question.trim() || isAnswering}>
          {isAnswering ? "Looking that up..." : "Ask the guide"}
        </Button>
        {answer && <p className="text-sm leading-7 mt-4">{answer}</p>}
        {answerError && (
          <p className="info-note mt-3" role="alert">
            {answerError}
          </p>
        )}
      </form>
      <div className="empty-state">
        A verified campus directory or FAQ feed hasn?t been connected yet. For location and service
        details, confirm with your college.
      </div>
    </>
  );
}
