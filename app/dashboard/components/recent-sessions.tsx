import type { DashboardData } from "./types";

export function RecentSessions({ data }: { data: DashboardData["review"] }) {
  return (
    <section className="bg-white border border-[#e5eaf3] rounded-[20px] p-[23px] max-[640px]:p-5" aria-labelledby="review-title">
      <p className="text-[11px] font-[750] tracking-[1.5px] text-[#b51b43] mt-0 mb-1">{data.eyebrow}</p>
      <h2 className="text-[22px] font-bold leading-[1.25] tracking-[-.35px] m-0 max-[640px]:text-[21px]" id="review-title">{data.title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm [&_thead_th]:text-[#6c768a] [&_thead_th]:text-[10px] [&_thead_th]:tracking-[1px] [&_thead_th]:font-bold [&_thead_th]:uppercase [&_thead_th]:pt-3 [&_thead_th]:pr-3 [&_thead_th]:pb-2 [&_thead_th]:pl-0 [&_td]:py-2 [&_td]:pr-3 [&_td]:pl-0 [&_td]:border-t [&_td]:border-[#eff2f7] [&_th[scope=row]]:py-2 [&_th[scope=row]]:pr-3 [&_th[scope=row]]:pl-0 [&_th[scope=row]]:border-t [&_th[scope=row]]:border-[#eff2f7] [&_tbody_th]:font-bold [&_tbody_th]:leading-[1.25] [&_td:last-child]:pr-0 [&_th:last-child]:pr-0 min-w-237.5 [&_thead_th:first-child]:w-[18%] [&_td:last-child]:text-right">
          <thead><tr><th scope="col">Date</th><th scope="col">Section and mode</th><th scope="col">Score</th><th scope="col">Skill focused on</th><th scope="col">Top reason for misses</th><th scope="col"><span className="sr-only">Review session</span></th></tr></thead>
          <tbody>
            {data.sessions.map((session) => (
              <tr key={session.id}>
                <td>{session.date}</td><th scope="row">{session.section}</th><td>{session.score}</td><td>{session.skill}</td><td>{session.reason}</td>
                <td><button className="inline-flex justify-center items-center min-h-10.5 min-w-23.5 py-2.5 px-4.5 border border-[#536789] rounded-xl text-xs font-bold bg-white text-[#1e335f] enabled:hover:bg-[#f1f4fa] [&:is(a):hover]:bg-[#f1f4fa] disabled:cursor-not-allowed" type="button" disabled title="Sample session — review will be available when session data is connected">Review</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
