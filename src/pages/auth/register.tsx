import { useState, useEffect } from 'react';
import { useLocation, Link } from 'wouter';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  ArrowLeft,
  Sparkles,
  CheckCircle,
  Phone,
  School,
} from 'lucide-react';
import { API_BASE_URL } from '@/lib/api-config';
import {
  CURRICULUM_BOARD_OPTIONS,
  INDIVIDUAL_CLASS_OPTIONS,
  INDIVIDUAL_COURSE_OPTIONS,
  INDIVIDUAL_SUBJECT_OPTIONS,
  INDIVIDUAL_TRIAL_DAYS,
} from '@/lib/individual-signup';
import { classNumbersFromLabel, IIT_TRACK_SPECS, tracksForClass } from '@/lib/iit-track-specs';
import { cn } from '@/lib/utils';

type RoleType = 'student' | 'teacher';

const Register = () => {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student' as RoleType,
    schoolName: '',
    phone: '',
    classNumber: '',
    curriculumBoard: 'CBSE',
    interestedCourses: [] as string[],
    interestedSubjects: [] as string[],
    iitCategories: [] as string[],
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const classParam = params.get('class') || '';
    const trackParam = String(params.get('track') || '').toUpperCase();
    const packageParam = String(params.get('package') || '').toLowerCase();
    if (!classParam && !trackParam && !packageParam) return;
    setFormData((prev) => {
      const next = { ...prev };
      if (classParam) next.classNumber = classParam;
      if (trackParam && IIT_TRACK_SPECS.some((t) => t.code === trackParam)) {
        next.iitCategories = [trackParam];
      }
      if (packageParam === 'iit' && !next.interestedCourses.includes('IIT Foundation')) {
        next.interestedCourses = [...next.interestedCourses, 'IIT Foundation'];
      }
      if (packageParam === 'board' && !next.interestedCourses.includes('Board Exams')) {
        next.interestedCourses = [...next.interestedCourses, 'Board Exams'];
      }
      return next;
    });
  }, []);

  const toggleInList = (key: 'interestedCourses' | 'interestedSubjects' | 'iitCategories', value: string) => {
    setFormData((prev) => {
      const list = prev[key];
      const next = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
      return { ...prev, [key]: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setIsLoading(false);
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      setIsLoading(false);
      return;
    }
    if (!formData.schoolName.trim()) {
      setError('School name is required');
      setIsLoading(false);
      return;
    }
    const phoneDigits = formData.phone.replace(/\D/g, '');
    if (phoneDigits.length !== 10) {
      setError('Phone number must be exactly 10 digits');
      setIsLoading(false);
      return;
    }
    if (formData.role === 'student' && !formData.classNumber) {
      setError('Please select your class');
      setIsLoading(false);
      return;
    }
    if (formData.interestedCourses.length === 0) {
      setError('Select at least one course you are interested in');
      setIsLoading(false);
      return;
    }
    if (formData.interestedSubjects.length === 0) {
      setError('Select at least one subject');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          password: formData.password,
          role: formData.role,
          schoolName: formData.schoolName.trim(),
          phone: phoneDigits,
          classNumber: formData.classNumber,
          curriculumBoard: formData.curriculumBoard,
          interestedCourses: formData.interestedCourses,
          interestedSubjects: formData.interestedSubjects,
          iitCategories: formData.iitCategories,
          accountSource: 'web_register',
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage(
          data.message ||
            `Account created. Your ${INDIVIDUAL_TRIAL_DAYS}-day free trial has started.`,
        );
        setSuccess(true);
        setTimeout(() => setLocation('/auth/login'), 2500);
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-50 via-white to-orange-50 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md text-center"
        >
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
            <CheckCircle className="h-10 w-10 text-emerald-600" />
          </div>
          <h2 className="mb-3 text-2xl font-bold text-slate-900">Account created</h2>
          <p className="mb-6 text-slate-600">{successMessage}</p>
          <p className="mb-6 text-sm text-slate-500">
            After {INDIVIDUAL_TRIAL_DAYS} days you will be asked to subscribe to continue.
          </p>
          <Link href="/auth/login">
            <Button className="bg-gradient-to-r from-orange-500 to-sky-500 text-white">
              Go to Sign In
            </Button>
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-sky-50 via-white to-orange-50 px-4 py-8 sm:py-12 2xl:py-16 board:px-10 board:py-20">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        
        
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 mx-auto w-full max-w-3xl 2xl:max-w-4xl board:max-w-5xl"
      >
        <Card className="border-white/40 bg-white shadow-xl board:shadow-2xl">
          <CardHeader className="space-y-3 px-5 text-center sm:px-8 board:space-y-4 board:px-12 board:pt-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-orange-500 to-sky-500 board:h-16 board:w-16">
              <Sparkles className="h-7 w-7 text-white board:h-8 board:w-8" />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900 board:text-4xl">
              Individual signup
            </CardTitle>
            <p className="text-sm text-slate-600 sm:text-base board:text-lg">
              Teachers and students — start a free {INDIVIDUAL_TRIAL_DAYS}-day trial. We store your
              profile so we can match products, class, and subjects.
            </p>
          </CardHeader>

          <CardContent className="space-y-5 px-5 pb-8 sm:px-8 board:space-y-6 board:px-12 board:pb-12">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label>I am a *</Label>
                  <Select
                    value={formData.role}
                    onValueChange={(v) =>
                      setFormData((p) => ({ ...p, role: v as RoleType }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="student">Student</SelectItem>
                      <SelectItem value="teacher">Teacher</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fullName">Full name *</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="fullName"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="pl-10"
                      placeholder="Your full name"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="schoolName">School name *</Label>
                  <div className="relative">
                    <School className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="schoolName"
                      value={formData.schoolName}
                      onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                      className="pl-10"
                      placeholder="School / coaching name"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone *</Label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="phone"
                      inputMode="numeric"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                        })
                      }
                      className="pl-10"
                      placeholder="10-digit mobile"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="pl-10"
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Class {formData.role === 'student' ? '*' : '(optional)'}</Label>
                  <Select
                    value={formData.classNumber || undefined}
                    onValueChange={(v) => {
                      const n = classNumbersFromLabel(v);
                      const allowed = new Set(tracksForClass(n).map((t) => t.code as string));
                      setFormData({
                        ...formData,
                        classNumber: v,
                        iitCategories: formData.iitCategories.filter((c) => allowed.has(c)),
                      });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select class" />
                    </SelectTrigger>
                    <SelectContent>
                      {INDIVIDUAL_CLASS_OPTIONS.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Curriculum board *</Label>
                  <Select
                    value={formData.curriculumBoard}
                    onValueChange={(v) => setFormData({ ...formData, curriculumBoard: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRICULUM_BOARD_OPTIONS.map((b) => (
                        <SelectItem key={b} value={b}>
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <Label className="text-sm font-semibold text-slate-900">
                  Course interested in *
                </Label>
                <p className="text-xs text-slate-500">Select one or more pathways.</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  {INDIVIDUAL_COURSE_OPTIONS.map((course) => {
                    const checked = formData.interestedCourses.includes(course);
                    return (
                      <label
                        key={course}
                        className={cn(
                          'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm',
                          checked
                            ? 'border-orange-300 bg-orange-50 text-orange-950'
                            : 'border-slate-200 bg-white text-slate-700',
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleInList('interestedCourses', course)}
                        />
                        {course}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <Label className="text-sm font-semibold text-slate-900">
                  IIT material (Asli Prep Alpha / Beta / Gamma)
                </Label>
                <p className="text-xs text-slate-500">
                  Optional for Board-only. If you pick a track, Vidya, quizzes and practice exams follow that Asli Prep
                  book for your class.
                </p>
                <div className="mt-3 grid gap-2">
                  {IIT_TRACK_SPECS.map((spec) => {
                    const classN = classNumbersFromLabel(formData.classNumber);
                    const allowed = !classN || spec.classNumbers.includes(classN);
                    const checked = formData.iitCategories.includes(spec.code);
                    return (
                      <label
                        key={spec.code}
                        className={cn(
                          'flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 text-sm',
                          checked
                            ? 'border-sky-300 bg-sky-50 text-sky-950'
                            : 'border-slate-200 bg-white text-slate-700',
                          !allowed && 'cursor-not-allowed opacity-45',
                        )}
                      >
                        <Checkbox
                          className="mt-0.5"
                          disabled={!allowed}
                          checked={checked}
                          onCheckedChange={() => {
                            if (!allowed) return;
                            toggleInList('iitCategories', spec.code);
                          }}
                        />
                        <span>
                          <span className="block font-semibold">
                            {spec.book}{' '}
                            <span className="font-normal text-slate-500">· {spec.classes}</span>
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-500">{spec.forWhom}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <Label className="text-sm font-semibold text-slate-900">Subjects *</Label>
                <p className="text-xs text-slate-500">Which subjects do you want to study or teach?</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  {INDIVIDUAL_SUBJECT_OPTIONS.map((subj) => {
                    const checked = formData.interestedSubjects.includes(subj);
                    return (
                      <label
                        key={subj}
                        className={cn(
                          'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm',
                          checked
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                            : 'border-slate-200 bg-white text-slate-700',
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleInList('interestedSubjects', subj)}
                        />
                        {subj}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="password">Password *</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="pl-10 pr-10"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm password *</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={formData.confirmPassword}
                      onChange={(e) =>
                        setFormData({ ...formData, confirmPassword: e.target.value })
                      }
                      className="pl-10 pr-10"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-500">
                By creating an account you get {INDIVIDUAL_TRIAL_DAYS} days free. After that,
                payment is required to continue using ASLILEARN individually.
              </p>

              <Button
                type="submit"
                disabled={isLoading}
                className="h-11 w-full bg-gradient-to-r from-orange-500 to-sky-500 text-white"
              >
                {isLoading ? 'Creating account…' : `Start ${INDIVIDUAL_TRIAL_DAYS}-day free trial`}
              </Button>
            </form>

            <div className="text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link href="/auth/login" className="font-medium text-sky-700 hover:underline">
                Sign in
              </Link>
            </div>
            <div className="text-center">
              <Link
                href="/"
                className="inline-flex items-center text-sm text-slate-500 hover:text-slate-800"
              >
                <ArrowLeft className="mr-1 h-4 w-4" />
                Back to Home
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default Register;
