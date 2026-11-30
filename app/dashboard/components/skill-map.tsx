import Link from "next/link";
import type { DashboardData } from "./types";

export function SkillMap({ data }: { data: DashboardData["skillMap"] }) {
  return (
    <section className="bg-white border border-[#e5eaf3] rounded-[20px] p-[23px] max-[640px]:p-5" aria-labelledby="skills-title">
      <p className="text-[11px] font-[750] tracking-[1.5px] text-[#b51b43] mt-0 mb-1">{data.eyebrow}</p>
      <h2 className="text-[22px] font-bold leading-[1.25] tracking-[-.35px] m-0 max-[640px]:text-[21px]" id="skills-title">{data.title}</h2>
      <p className="text-[#6c768a] mt-[5px] mb-4 text-sm">{data.description}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm [&_thead_th]:text-[#6c768a] [&_thead_th]:text-[10px] [&_thead_th]:tracking-[1px] [&_thead_th]:font-bold [&_thead_th]:uppercase [&_thead_th]:pt-3 [&_thead_th]:pr-3 [&_thead_th]:pb-2 [&_thead_th]:pl-0 [&_td]:py-[9px] [&_td]:pr-3 [&_td]:pl-0 [&_td]:border-t [&_td]:border-[#eff2f7] [&_th[scope=row]]:py-[9px] [&_th[scope=row]]:pr-3 [&_th[scope=row]]:pl-0 [&_th[scope=row]]:border-t [&_th[scope=row]]:border-[#eff2f7] [&_tbody_th]:font-bold [&_tbody_th]:leading-[1.25] [&_td:last-child]:pr-0 [&_th:last-child]:pr-0 min-w-160 table-fixed [&_thead_th:nth-child(1)]:w-[31%] [&_thead_th:nth-child(2)]:w-1/5 [&_thead_th:nth-child(3)]:w-[26%] [&_thead_th:nth-child(4)]:w-[10%] [&_thead_th:nth-child(5)]:w-[13%]">
          <thead><tr><th scope="col">Skill</th><th scope="col">Status</th><th scope="col">Correct</th><th scope="col">Trend</th><th scope="col"><span className="sr-only">Practice skill</span></th></tr></thead>
          {data.groups.map((group) => (
            <tbody key={group.label}>
              <tr className="[&_th]:border-t-0 [&_th]:pt-[21px] [&_th]:px-0 [&_th]:pb-1.5 [&_th]:text-[#6c768a] [&_th]:text-[11px] [&_th]:tracking-[1px]"><th colSpan={5} scope="rowgroup">{group.label}</th></tr>
              {group.skills.map((skill) => (
                <tr key={skill.name}>
                  <th scope="row">{skill.name}</th>
                  <td><span className="inline-block whitespace-nowrap py-[3px] px-2.5 rounded-[20px] text-[11px] font-bold data-[tone=focus]:bg-[#fce7ed] data-[tone=focus]:text-[#b51b43] data-[tone=watch]:bg-[#fff1cc] data-[tone=watch]:text-[#825000] data-[tone=solid]:bg-[#dcf2e7] data-[tone=solid]:text-[#176843] data-[tone=muted]:bg-[#ebeff5] data-[tone=muted]:text-[#4e596c]" data-tone={skill.tone}>{skill.status}</span></td>
                  <td>
                    <div className="h-2 bg-[#e8ecf5] rounded-md overflow-hidden [&_span]:block [&_span]:h-full [&_span]:rounded-[inherit] [&_[data-tone=focus]]:bg-[#d51d4c] [&_[data-tone=watch]]:bg-[#b37400] [&_[data-tone=solid]]:bg-[#1c8c58] [&_[data-tone=muted]]:bg-[#8b96aa] [&_[data-tone=blue]]:bg-[#3d5eaf]"><span data-tone={skill.tone} style={{ width: `${skill.correct / skill.total * 100}%` }} /></div>
                    <span className="text-[#6c768a] text-[13px] m-0">{skill.correct} of {skill.total}</span>
                  </td>
                  <td>{skill.trend}</td>
                  <td><Link className="inline-flex justify-center items-center min-h-10.5 min-w-23.5 py-2.5 px-4.5 border border-[#536789] rounded-xl text-xs font-bold bg-white text-[#1e335f] enabled:hover:bg-[#f1f4fa] [&:is(a):hover]:bg-[#f1f4fa] disabled:cursor-not-allowed" href={skill.href} aria-label={`Practice ${skill.name}`}>Practice</Link></td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <p className="text-xs text-[#6c768a] mt-3.5 mb-0">{data.note}</p>
    </section>
  );
}
