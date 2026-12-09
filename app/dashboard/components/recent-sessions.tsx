import Link from "next/link";
import { formatDate, type RecentSession } from "../../../lib/dashboard";
import { BUTTON, CARD, EYEBROW, H2 } from "./page-shell";

export function RecentSessions({ data }: { data: RecentSession[] }) {
  return (
    <section className={CARD} aria-labelledby="review-title">
      <p className={EYEBROW}>RECENT SESSIONS</p>
      <h2 className={H2} id="review-title">Review what happened</h2>
      {data.length === 0 ? (
        <p className="text-[#6c768a] mt-[5px] mb-0 text-sm">Finished sessions show up here.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm [&_thead_th]:text-[#6c768a] [&_thead_th]:text-[10px] [&_thead_th]:tracking-[1px] [&_thead_th]:font-bold [&_thead_th]:uppercase [&_thead_th]:pt-3 [&_thead_th]:pr-3 [&_thead_th]:pb-2 [&_thead_th]:pl-0 [&_td]:py-2 [&_td]:pr-3 [&_td]:pl-0 [&_td]:border-t [&_td]:border-[#eff2f7] [&_th[scope=row]]:py-2 [&_th[scope=row]]:pr-3 [&_th[scope=row]]:pl-0 [&_th[scope=row]]:border-t [&_th[scope=row]]:border-[#eff2f7] [&_tbody_th]:font-bold [&_tbody_th]:leading-[1.25] [&_td:last-child]:pr-0 [&_th:last-child]:pr-0 min-w-237.5 [&_thead_th:first-child]:w-[16%] [&_td:last-child]:text-right">
            <thead><tr><th scope="col">Date</th><th scope="col">Section and mode</th><th scope="col">Score</th><th scope="col">Skill focused on</th><th scope="col">Top reason for misses</th><th scope="col"><span className="sr-only">Review session</span></th></tr></thead>
            <tbody>
              {data.map((session) => (
                <tr key={session.session_id}>
                  <td>{formatDate(session.completed_at)}</td>
                  <th scope="row">{session.label}</th>
                  <td>{session.correct}/{session.total}</td>
                  <td>{session.focused_on}</td>
                  <td>{session.top_reason ?? "–"}</td>
                  <td><Link className={BUTTON} href={session.mode === "exam" ? `/exam/result?session=${session.session_id}` : `/dashboard/review?session=${session.session_id}`} aria-label={`Review ${session.label} on ${formatDate(session.completed_at)}`}>Review</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
