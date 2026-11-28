import { useState, type FormEvent } from "react";
import { Building2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { campusApi, type SignedInStudent } from "@/lib/campus-api";

type StudentProfile = {
  name: string;
  college: string;
  course: string;
  year: number;
  interests: string[];
  bio: string;
  discoverable: boolean;
};

export function StudentProfileSetup({
  student,
  onComplete,
}: {
  student: SignedInStudent;
  onComplete: (college: string) => void;
}) {
  const [form, setForm] = useState({
    name: student.name,
    college: student.college ?? "",
    course: "",
    year: 1,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    void campusApi<{ profile: StudentProfile }>("/me/profile", {
      method: "PUT",
      body: JSON.stringify({
        ...form,
        interests: [],
        bio: "",
        discoverable: false,
      }),
    })
      .then(({ profile }) => onComplete(profile.college))
      .catch((cause: unknown) =>
        setError(
          cause instanceof Error ? cause.message : "Your student details could not be saved.",
        ),
      )
      .finally(() => setSaving(false));
  };

  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
        <Building2 aria-hidden="true" size={24} />
      </div>
      <p className="text-sm font-medium text-primary">One quick step before your dashboard</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Tell us about your college</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Add your student details once to personalize your CampusSync workspace.
      </p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <label className="block space-y-1.5 text-sm font-medium">
          Your name
          <input
            required
            maxLength={80}
            autoComplete="name"
            className="w-full rounded-md border bg-background px-3 py-2.5 font-normal"
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
          />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          College or university
          <input
            required
            maxLength={160}
            autoComplete="organization"
            placeholder="Your college name"
            className="w-full rounded-md border bg-background px-3 py-2.5 font-normal"
            value={form.college}
            onChange={(event) =>
              setForm((current) => ({ ...current, college: event.target.value }))
            }
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm font-medium">
            Course or program
            <input
              required
              maxLength={120}
              autoComplete="organization-title"
              placeholder="e.g. Computer Science"
              className="w-full rounded-md border bg-background px-3 py-2.5 font-normal"
              value={form.course}
              onChange={(event) =>
                setForm((current) => ({ ...current, course: event.target.value }))
              }
            />
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            Year of study
            <input
              required
              type="number"
              min={1}
              max={10}
              className="w-full rounded-md border bg-background px-3 py-2.5 font-normal"
              value={form.year}
              onChange={(event) =>
                setForm((current) => ({ ...current, year: Number(event.target.value) }))
              }
            />
          </label>
        </div>

        {error && (
          <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-900" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" className="h-11 w-full" disabled={saving}>
          {saving ? "Saving your details..." : "Save and open my dashboard"}
        </Button>
      </form>

      <p className="mt-5 flex items-start gap-2 border-t pt-4 text-xs leading-5 text-muted-foreground">
        <LockKeyhole className="mt-0.5 shrink-0" aria-hidden="true" size={15} />
        Your profile starts private. You can choose later whether other signed-in students can
        discover it.
      </p>
    </section>
  );
}
