export default function NotFound() {
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 shadow">
        <h1 className="text-3xl font-semibold text-slate-900">페이지를 찾을 수 없습니다.</h1>
        <p className="mt-4 text-slate-600">요청하신 경로에 해당하는 페이지가 없습니다.</p>
      </div>
    </main>
  );
}
