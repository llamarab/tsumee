/**
 * 入力欄のすぐ下に出すエラー(React Hook Form のエラーなど)。message が無ければ何も出さない。
 * 入力欄の aria-describedby に id を入れると、読み上げソフトが入力欄と一緒にエラーを読む
 *
 *   <Input aria-invalid={!!errors.email} aria-describedby="email-error" {...register("email")} />
 *   <FieldError id="email-error" message={errors.email?.message} />
 */
export default function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}
