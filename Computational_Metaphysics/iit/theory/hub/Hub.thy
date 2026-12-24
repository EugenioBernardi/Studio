(* Semantic dementia as loss of a hub. Units 'u; candidate systems are sets of units.
   Two facts about IIT 4.0's phi_s are taken as assumptions (both follow from its definition by
   minimum over partitions, and both are asserted on every simulated network):
   DEAD  a unit that cannot change state is in no irreducible system;
   SPLIT a system that falls into two parts with no connection between them is reducible. *)
theory Hub imports IIT_Exclusion.Exclusion begin

locale brain =
  fixes hub :: "'u::finite"
    and sense :: "'u \<Rightarrow> 'm"                      (* modality of each non-hub unit *)
    and conn :: "'u \<Rightarrow> 'u \<Rightarrow> bool"             (* direct connection, either direction *)
    and phi\<^sub>h phi\<^sub>d :: "'u set \<Rightarrow> real"           (* before and after the hub dies *)
  assumes DEAD: "hub \<in> X \<Longrightarrow> \<not> 0 < phi\<^sub>d X"
    and SPLIT: "\<lbrakk>X = A \<union> B; A \<noteq> {}; B \<noteq> {}; A \<inter> B = {};
                 \<forall>a\<in>A. \<forall>b\<in>B. \<not> conn a b \<and> \<not> conn b a\<rbrakk> \<Longrightarrow> \<not> 0 < phi\<^sub>d X"
begin

abbreviation "after \<equiv> substrate.RECUR share phi\<^sub>d"
abbreviation "after1 \<equiv> substrate.ONESHOT share phi\<^sub>d"
abbreviation "before \<equiv> substrate.RECUR share phi\<^sub>h"

definition UNIFIED where "UNIFIED X \<longleftrightarrow> (\<exists>a\<in>X - {hub}. \<exists>b\<in>X - {hub}. sense a \<noteq> sense b)"
definition STAR where   (* the senses meet only in the hub *)
  "STAR \<longleftrightarrow> (\<forall>a b. a \<noteq> hub \<and> b \<noteq> hub \<and> conn a b \<longrightarrow> sense a = sense b)"

lemma after_cand: "after X \<Longrightarrow> 0 < phi\<^sub>d X"
  using units.RECUR_iff units.cand_def by blast
lemma after1_after: "after1 X \<Longrightarrow> after X" by (rule units.oneshot_sub_recursive)

theorem hub_leaves: "after X \<Longrightarrow> hub \<notin> X" using after_cand DEAD by blast

text \<open>1. If the hub was part of the subject, that subject no longer exists as it was,
  whatever the senses receive and whatever they do.\<close>
theorem subject_changes: "before X \<Longrightarrow> hub \<in> X \<Longrightarrow> \<not> after X" using hub_leaves by blast

text \<open>2. If the senses meet only in the hub, no subject after its death spans two senses.
  Holds for both exclusion rules.\<close>
theorem star_splits: assumes "STAR" "after X" shows "\<not> UNIFIED X"
proof
  assume "UNIFIED X"
  then obtain a b where ab: "a \<in> X" "b \<in> X" "sense a \<noteq> sense b" unfolding UNIFIED_def by blast
  let ?A = "{x \<in> X. sense x = sense a}" and ?B = "{x \<in> X. sense x \<noteq> sense a}"
  have h: "hub \<notin> X" by (rule hub_leaves[OF assms(2)])
  have n: "\<forall>x\<in>?A. \<forall>y\<in>?B. \<not> conn x y \<and> \<not> conn y x"
  proof (intro ballI conjI notI)
    fix x y assume x: "x \<in> ?A" and y: "y \<in> ?B"
    have hh: "x \<noteq> hub" "y \<noteq> hub" using x y h by auto
    { assume "conn x y" hence "sense x = sense y" using assms(1) hh unfolding STAR_def by blast
      thus False using x y by simp }
    { assume "conn y x" hence "sense y = sense x" using assms(1) hh unfolding STAR_def by blast
      thus False using x y by simp }
  qed
  have "\<not> 0 < phi\<^sub>d X"
  proof (rule SPLIT[of X ?A ?B])
    show "X = ?A \<union> ?B" by blast
    show "?A \<noteq> {}" using ab by blast
    show "?B \<noteq> {}" using ab by (metis (mono_tags, lifting) empty_iff mem_Collect_eq)
    show "?A \<inter> ?B = {}" by blast
  qed (rule n)
  thus False using after_cand[OF assms(2)] by blast
qed

text \<open>The clinical reading: one subject, still seeing and hearing together after hub loss,
  implies a direct link between senses outside the hub.\<close>
corollary unity_needs_links:
  assumes "after X" "UNIFIED X"
  shows "\<exists>a b. a \<noteq> hub \<and> b \<noteq> hub \<and> conn a b \<and> sense a \<noteq> sense b"
  using star_splits[OF _ assms(1)] assms(2) unfolding STAR_def by blast

corollary unity_needs_links_oneshot:
  assumes "after1 X" "UNIFIED X"
  shows "\<exists>a b. a \<noteq> hub \<and> b \<noteq> hub \<and> conn a b \<and> sense a \<noteq> sense b"
  using unity_needs_links[OF after1_after[OF assms(1)] assms(2)] .

text \<open>3. If the hub was in no subject at all, and its loss changes no phi of the systems without it,
  every subject survives. Both conditions matter: a hub that sat in some other subject may have been
  excluding systems, and on the cause side a dead hub can still shift phi slightly.\<close>
theorem outside_stable:
  assumes "\<And>X. hub \<notin> X \<Longrightarrow> phi\<^sub>d X = phi\<^sub>h X" "\<And>X. hub \<in> X \<Longrightarrow> \<not> before X" "hub \<notin> X"
  shows "after X = before X"
proof -
  have "substrate.FIX share phi\<^sub>d before" unfolding units.FIX_def
  proof
    fix Y show "before Y = (units.cand phi\<^sub>d Y \<and> \<not> (\<exists>Z. before Z \<and> units.beats phi\<^sub>d Z Y))"
    proof (cases "hub \<in> Y")
      case True thus ?thesis using assms(2)[of Y] DEAD[of Y] unfolding units.cand_def by blast
    next
      case False
      have c: "units.cand phi\<^sub>d Y = units.cand phi\<^sub>h Y" unfolding units.cand_def using assms(1)[OF False] by simp
      have "before Z \<Longrightarrow> units.beats phi\<^sub>d Z Y = units.beats phi\<^sub>h Z Y" for Z
        using assms(1)[OF False] assms(1)[of Z] assms(2)[of Z] unfolding units.beats_def by metis
      hence "(\<exists>Z. before Z \<and> units.beats phi\<^sub>d Z Y) = (\<exists>Z. before Z \<and> units.beats phi\<^sub>h Z Y)" by blast
      thus ?thesis using c units.RECUR_iff[of phi\<^sub>h Y] by blast
    qed
  qed
  thus ?thesis using units.FIX_unique by metis
qed

end

text \<open>The assumptions have a model, with a subject that spans two senses after hub loss.\<close>
datatype w = Hb | Vi | Au
instance w :: finite by standard (rule finite_subset[of _ "{Hb,Vi,Au}"], auto intro: w.exhaust)
definition wphi :: "w set \<Rightarrow> real" where "wphi X = (if X = {Vi, Au} then 1 else 0)"
interpretation w: brain Hb "\<lambda>u. u = Au" "\<lambda>a b. a \<noteq> Hb \<and> b \<noteq> Hb" "\<lambda>X. if X = UNIV then 1 else 0" wphi
proof
  fix X assume "Hb \<in> X"
  hence "X \<noteq> {Vi, Au}" by auto
  thus "\<not> 0 < wphi X" unfolding wphi_def by simp
next
  fix X A B :: "w set"
  assume X: "X = A \<union> B" and ne: "A \<noteq> {}" "B \<noteq> {}"
    and n: "\<forall>a\<in>A. \<forall>b\<in>B. \<not> (a \<noteq> Hb \<and> b \<noteq> Hb) \<and> \<not> (b \<noteq> Hb \<and> a \<noteq> Hb)"
  obtain a b where ab: "a \<in> A" "b \<in> B" using ne by auto
  have "\<not> (a \<noteq> Hb \<and> b \<noteq> Hb)" using n ab by (metis (no_types))
  hence "Hb \<in> X" using X ab by auto
  hence "X \<noteq> {Vi, Au}" by auto
  thus "\<not> 0 < wphi X" unfolding wphi_def by simp
qed

lemma witness: "w.after {Vi, Au} \<and> w.UNIFIED {Vi, Au} \<and> \<not> w.STAR"
proof (intro conjI)
  show "w.after {Vi, Au}"
    by (subst units.RECUR_iff) (simp add: units.cand_def units.beats_def wphi_def)
  show "w.UNIFIED {Vi, Au}" unfolding w.UNIFIED_def by auto
  show "\<not> w.STAR" proof
    assume "w.STAR"
    hence "(Vi = Au) = (Au = Au)" unfolding w.STAR_def by (elim allE[of _ Vi] allE[of _ Au]) simp
    thus False by simp
  qed
qed

end
