(* Two disjoint hemispheres L, R and the whole W that contains both; no other candidates. *)
theory Hemispheres imports IIT_Exclusion.Exclusion begin

datatype h = L | R | W
instance h :: finite by standard (rule finite_subset[of _ "{L,R,W}"], auto intro: h.exhaust)
fun part :: "h \<Rightarrow> bool set" where "part L = {False}" | "part R = {True}" | "part W = {False,True}"
definition oh where "oh x y \<longleftrightarrow> part x \<inter> part y \<noteq> {}"
fun val :: "real \<Rightarrow> real \<Rightarrow> real \<Rightarrow> h \<Rightarrow> real" where
  "val l r w L = l" | "val l r w R = r" | "val l r w W = w"
interpretation H: substrate oh "val l r w" for l r w by unfold_locales (auto simp: oh_def)

lemma oh_simps [simp]: "oh L W" "oh W L" "oh R W" "oh W R" "\<not> oh L R" "\<not> oh R L" "oh x x"
  by (auto simp: oh_def) (cases x; simp)
lemma exh: "(\<exists>x::h. F x) \<longleftrightarrow> F L \<or> F R \<or> F W" by (metis h.exhaust)
lemma allh: "(\<forall>x::h. F x) \<longleftrightarrow> F L \<and> F R \<and> F W" by (metis h.exhaust)

lemmas rec = H.RECUR_iff[unfolded exh H.beats_def H.cand_def]
lemmas one = H.ONESHOT_def[unfolded allh H.cand_def]

text \<open>0 < l < r: right hemisphere more integrated. Regimes as w falls.\<close>
theorem intact: assumes "0 < l" "l < r" "r < w"
  shows "H.RECUR l r w W \<and> \<not> H.RECUR l r w L \<and> \<not> H.RECUR l r w R"
        "H.ONESHOT l r w W \<and> \<not> H.ONESHOT l r w L \<and> \<not> H.ONESHOT l r w R"
  using assms rec[of l r w L] rec[of l r w R] rec[of l r w W]
  by (auto simp: one)
theorem window: assumes "0 < l" "l < w" "w < r"
  shows "H.RECUR l r w L \<and> H.RECUR l r w R \<and> \<not> H.RECUR l r w W"        (* two subjects *)
        "\<not> H.ONESHOT l r w L \<and> H.ONESHOT l r w R \<and> \<not> H.ONESHOT l r w W"  (* one subject  *)
  using assms rec[of l r w L] rec[of l r w R] rec[of l r w W]
  by (auto simp: one)
theorem split: assumes "0 < w" "w < l" "l < r"
  shows "H.RECUR l r w L \<and> H.RECUR l r w R \<and> \<not> H.RECUR l r w W"
        "H.ONESHOT l r w L \<and> H.ONESHOT l r w R \<and> \<not> H.ONESHOT l r w W"
  using assms rec[of l r w L] rec[of l r w R] rec[of l r w W]
  by (auto simp: one)
end
