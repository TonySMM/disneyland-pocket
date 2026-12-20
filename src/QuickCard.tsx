// 攻略页顶部「12.23 现场速查口诀」：一屏可看完。事实带出处，建议类口诀明确标为建议。
const facts: [string, string, string?][] = [
  ['雷鸣山', '12-19 官网显示“因计划性维修暂时关闭”：33VIP 8 项里只剩 7 项可用，进园前先刷 App 确认', 'https://www.shanghaidisneyresort.com/zh-cn/experience/attraction/roaring-rapids'],
  ['开园首冲', '热力追踪不在快通内，免排队入园后直奔疯狂动物城；赶不上就走官方标注的单人排队区', 'https://www.shanghaidisneyresort.com/zh-cn/experience/attraction/zootopia-hot-pursuit'],
  ['小镇亮灯', '迪士尼小镇圣诞树亮灯礼 12.23 周三不举行（只在周五至周日及 12.24、12.31）', 'https://www.sohu.com/a/1109789246_391486'],
  ['现金', '带几枚 1 元硬币（部分储物柜）和 10 元纸币（纪念币机只收纸币）——游记经验', 'https://touch.travel.qunar.com/youji/7672840'],
  ['小游戏', '约 30–35 元/局（对对乐最新实拍 35 元/次，以现场标价为准）；每人 ≤ 3 局，到了就停', 'https://www.douyin.com/shipin/7302135949092210688'],
]
const tips: [string, string][] = [
  ['黄昏窗口', '日落约 16:56（天文推算）→ 16:30–17:20 拍黄昏到亮灯；光轮顶棚 17:10 后最出片'],
  ['焦段', '城堡正面 0.5x 竖拍、塔尖顶到上沿 · 城堡远景 2x–3x 长焦压缩 · 动物城 0.5x 拉透视、1x 虚化招牌'],
  ['构图', '人物站画面下 1/3，头顶留背景 · 长焦显脸小、广角显腿长 · 竖拍时手机略低于腰'],
  ['暗场', '关闪光、开夜景、手肘贴身；乘坐中不举手机，出站再补拍'],
  ['园规', '自拍杆、三脚架按不能带准备，夜景全部手持（以官方乐园须知为准）'],
]
export function QuickCard() {
  return <details className="panel quickCard" open>
    <summary><b><i aria-hidden="true">✦</i>12.23 现场速查口诀</b><small>点此收起 / 展开</small></summary>
    <ul className="quickFacts">{facts.map(([k, v, url]) => <li key={k}><b>{k}</b><span>{v}
      {url && <> <a className="ref" href={url} target="_blank" rel="noopener noreferrer">出处</a></>}</span></li>)}</ul>
    <p className="quickHead">拍照口诀 · 建议，非事实</p>
    <ul className="quickTips">{tips.map(([k, v]) => <li key={k}><b>{k}</b><span>{v}</span></li>)}</ul>
  </details>
}
