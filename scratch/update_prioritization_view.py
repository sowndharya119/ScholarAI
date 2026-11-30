file_path = 'D:/sriramajayam/newbeg/src/components/ScholarshipPrioritizationView.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add applied badge in card header
badge_target = """                    {/* Effort Badge */}
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800/80 text-slate-300 border border-slate-700/60">
                      ⚡ {sch.effort.level}
                    </span>
                  </div>"""

badge_replace = """                    {/* Effort Badge */}
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800/80 text-slate-300 border border-slate-700/60">
                      ⚡ {sch.effort.level}
                    </span>

                    {/* Already Applied Status Badge */}
                    {sch.is_already_applied && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 shadow-sm">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span>Applied ({sch.application_status || 'Submitted'})</span>
                      </span>
                    )}
                  </div>"""

if badge_target in content:
    content = content.replace(badge_target, badge_replace, 1)
    print('Header badge updated')
else:
    print('Badge target not found')

# 2. Update Action button to handle already-applied state
action_target = """                <button
                  type="button"
                  onClick={() => onApply && onApply(sch)}
                  className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg ${isHigh ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-950/40' : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-950/40'}`}
                >
                  <span>Select &amp; Start RPA Verification</span>
                  <ArrowRight className="w-4 h-4" />
                </button>"""

action_replace = """                {sch.is_already_applied ? (
                  <div className="px-4 py-2.5 rounded-xl text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Dossier Submitted ({sch.application_status || 'Under Review'})</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onApply && onApply(sch)}
                    className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg ${isHigh ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-950/40' : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-950/40'}`}
                  >
                    <span>Select &amp; Start RPA Verification</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}"""

if action_target in content:
    content = content.replace(action_target, action_replace, 1)
    print('Action button updated')
else:
    print('Action target not found')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print('ScholarshipPrioritizationView updated successfully')
