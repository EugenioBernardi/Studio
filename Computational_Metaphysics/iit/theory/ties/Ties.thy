(* What happens when overlapping systems tie. *)
theory Ties imports IIT_Exclusion.Exclusion begin

context substrate begin

definition UNBEATEN where "UNBEATEN x \<longleftrightarrow> cand x \<and> \<not> (\<exists>y. beats y x)"

theorem tie_impossibility:  (* no selection at all can be non-overlapping and grounded *)
  assumes "x \<noteq> y" "ov x y" "UNBEATEN x" "UNBEATEN y"
  shows "\<not> (\<exists>C. NO_OVERLAP C \<and> GROUNDED C)"
  using assms unfolding UNBEATEN_def NO_OVERLAP_def GROUNDED_def by blast

definition WEAKLY_GROUNDED where   (* an equal, existing rival may exclude *)
  "WEAKLY_GROUNDED C \<longleftrightarrow> (\<forall>x. cand x \<and> \<not> C x \<longrightarrow> (\<exists>y. C y \<and> ov x y \<and> phi x \<le> phi y))"

theorem weak_exists: "\<exists>C. INTEGRATED C \<and> NO_OVERLAP C \<and> WEAKLY_GROUNDED C"
  using greedy_props[of "{x. cand x}"]
  by (intro exI[of _ "\<lambda>x. x \<in> greedy {x. cand x}"])
     (auto simp: INTEGRATED_def NO_OVERLAP_def WEAKLY_GROUNDED_def)

text \<open>The published treatment of unresolved ties (Marshall et al. 2023, Algorithm A1; IIT 4.0
  S1 Text once the tie in structure integrated information also fails): drop the tied systems, go on.\<close>
definition tier where "tier S = {x \<in> S. \<forall>y\<in>S. phi y \<le> phi x}"
definition clear where "clear S = {x \<in> tier S. \<not> (\<exists>y\<in>tier S. y \<noteq> x \<and> ov x y)}"
definition rest where "rest S = {x \<in> S. x \<notin> tier S \<and> \<not> (\<exists>y\<in>clear S. ov x y)}"

lemma tier_ne: "S \<noteq> {} \<Longrightarrow> tier S \<noteq> {}" using top_max unfolding tier_def by blast

function dropties :: "'s set \<Rightarrow> 's set" where
  "dropties S = (if S = {} then {} else clear S \<union> dropties (rest S))"
  by pat_completeness auto
termination
proof (relation "measure card")
  fix S :: "'s set" assume "S \<noteq> {}"
  hence "rest S \<subset> S" using tier_ne[of S] unfolding rest_def tier_def by blast
  thus "(rest S, S) \<in> measure card" by (simp add: psubset_card_mono)
qed simp
declare dropties.simps [simp del]

lemma dropties_empty: "dropties {} = {}" by (subst dropties.simps) simp
lemma dropties_step: "S \<noteq> {} \<Longrightarrow> dropties S = clear S \<union> dropties (rest S)"
  by (subst dropties.simps) simp

lemma clear_sub: "clear S \<subseteq> S"
  unfolding clear_def tier_def by (rule subsetI) simp
lemma clear_sep: assumes "x \<in> clear S" "y \<in> clear S" "ov x y" shows "x = y"
proof (rule ccontr)
  assume "x \<noteq> y"
  hence "y \<noteq> x" by simp
  moreover have "y \<in> tier S" using assms(2) unfolding clear_def by simp
  moreover have "\<not> (\<exists>z\<in>tier S. z \<noteq> x \<and> ov x z)" using assms(1) unfolding clear_def by simp
  ultimately show False using assms(3) by blast
qed
lemma rest_sub: "rest S \<subseteq> S" unfolding rest_def by (rule subsetI) simp
lemma rest_sep: "x \<in> rest S \<Longrightarrow> y \<in> clear S \<Longrightarrow> \<not> ov x y" unfolding rest_def by simp

lemma dropties_props:
  "dropties S \<subseteq> S \<and> (\<forall>x\<in>dropties S. \<forall>y\<in>dropties S. ov x y \<longrightarrow> x = y)"
proof (induction "card S" arbitrary: S rule: less_induct)
  case less
  show ?case
  proof (cases "S = {}")
    case True show ?thesis unfolding True dropties_empty by simp
  next
    case False
    have d: "dropties S = clear S \<union> dropties (rest S)" by (rule dropties_step[OF False])
    obtain t where t: "t \<in> tier S" "t \<in> S" using tier_ne[OF False] unfolding tier_def by auto
    have "t \<notin> rest S" using t(1) unfolding rest_def by simp
    hence "rest S \<subset> S" using t(2) rest_sub by blast
    hence c: "card (rest S) < card S" by (simp add: psubset_card_mono)
    note IH = less[OF c]
    have sub: "dropties S \<subseteq> S" unfolding d using IH clear_sub rest_sub by blast
    have "x = y" if x: "x \<in> dropties S" and y: "y \<in> dropties S" and o: "ov x y" for x y
    proof -
      consider "x \<in> clear S" "y \<in> clear S" | "x \<in> dropties (rest S)" "y \<in> dropties (rest S)"
        | "x \<in> clear S" "y \<in> dropties (rest S)" | "x \<in> dropties (rest S)" "y \<in> clear S"
        using x y unfolding d by blast
      thus ?thesis
      proof cases
        case 1 thus ?thesis using clear_sep o by blast
      next
        case 2 thus ?thesis using IH o by blast
      next
        case 3
        hence "y \<in> rest S" using IH by blast
        thus ?thesis using rest_sep[of y S x] 3(1) ov_sym[OF o] by blast
      next
        case 4
        hence "x \<in> rest S" using IH by blast
        thus ?thesis using rest_sep[of x S y] 4(2) o by blast
      qed
    qed
    thus ?thesis using sub by blast
  qed
qed

theorem dropties_no_overlap: "NO_OVERLAP (\<lambda>x. x \<in> dropties S)"
  using dropties_props unfolding NO_OVERLAP_def by blast

theorem dropties_ungrounded:  (* a system tied at the top is excluded by nothing that exists *)
  assumes xy: "x \<noteq> y" "ov x y" and cx: "cand x" and eq: "phi x = phi y" and mx: "\<And>z. phi z \<le> phi x"
  shows "x \<notin> dropties {x. cand x}"
    and "\<not> (\<exists>z\<in>dropties {x. cand x}. ov x z \<and> phi x \<le> phi z)"
proof -
  define S where "S = {x. cand x}"
  have xS: "x \<in> S" "y \<in> S" using cx eq unfolding S_def cand_def by simp_all
  hence ne: "S \<noteq> {}" by blast
  have xt: "x \<in> tier S" using xS mx unfolding tier_def by simp
  have yt: "y \<in> tier S" using xS mx eq unfolding tier_def by simp
  have "\<exists>z\<in>tier S. z \<noteq> x \<and> ov x z" using yt xy by (metis (no_types))
  hence xc: "x \<notin> clear S" unfolding clear_def by simp
  have d: "dropties S = clear S \<union> dropties (rest S)" by (rule dropties_step[OF ne])
  have sub: "dropties (rest S) \<subseteq> rest S" using dropties_props by blast
  have nr: "phi z < phi x" if "z \<in> rest S" for z
  proof (rule ccontr)
    assume "\<not> phi z < phi x"
    hence "phi z = phi x" using mx[of z] by linarith
    hence "z \<in> tier S" using that mx unfolding rest_def tier_def by simp
    thus False using that unfolding rest_def by simp
  qed
  have "x \<notin> dropties (rest S)" using sub nr[of x] by blast
  thus "x \<notin> dropties {x. cand x}" using d xc unfolding S_def by blast
  show "\<not> (\<exists>z\<in>dropties {x. cand x}. ov x z \<and> phi x \<le> phi z)"
  proof
    assume "\<exists>z\<in>dropties {x. cand x}. ov x z \<and> phi x \<le> phi z"
    then obtain z where z: "z \<in> dropties S" "ov x z" "phi x \<le> phi z" unfolding S_def by blast
    have "z \<notin> rest S" using nr[of z] z(3) by linarith
    hence zc: "z \<in> clear S" using z(1) d sub by blast
    have "z \<noteq> x" using zc xc by blast
    hence "\<exists>u\<in>tier S. u \<noteq> z \<and> ov z u" using xt ov_sym[OF z(2)] by (metis (no_types))
    moreover have "\<not> (\<exists>u\<in>tier S. u \<noteq> z \<and> ov z u)" using zc unfolding clear_def by simp
    ultimately show False by (rule notE[rotated])
  qed
qed

end

text \<open>Concrete case: units 0-3, A={0,1} and B={1,2} tie, C={2,3} is weaker.\<close>
datatype sys = A | B | C
instance sys :: finite by standard (rule finite_subset[of _ "{A,B,C}"], auto intro: sys.exhaust)
lemma UNIV_sys: "UNIV = {A,B,C}" using sys.exhaust by auto
fun cells :: "sys \<Rightarrow> nat set" where "cells A = {0,1}" | "cells B = {1,2}" | "cells C = {2,3}"
definition ph :: "sys \<Rightarrow> real" where "ph s = (case s of A \<Rightarrow> 2 | B \<Rightarrow> 2 | C \<Rightarrow> 1)"
interpretation tie: substrate "\<lambda>x y. cells x \<inter> cells y \<noteq> {}" ph by unfold_locales auto

lemma alls: "(\<forall>x::sys. F x) \<longleftrightarrow> F A \<and> F B \<and> F C"
proof
  assume a: "F A \<and> F B \<and> F C" show "\<forall>x. F x"
  proof fix x show "F x" using a by (cases x) auto qed
qed blast
lemma exs: "(\<exists>x::sys. F x) \<longleftrightarrow> F A \<or> F B \<or> F C" using alls[of "\<lambda>x. \<not> F x"] by blast

lemma two_answers:   (* with a tie, two incompatible selections are equally good *)
  "tie.NO_OVERLAP (\<lambda>s. s = A \<or> s = C)" "tie.WEAKLY_GROUNDED (\<lambda>s. s = A \<or> s = C)"
  "tie.NO_OVERLAP (\<lambda>s. s = B)" "tie.WEAKLY_GROUNDED (\<lambda>s. s = B)"
  unfolding tie.NO_OVERLAP_def tie.WEAKLY_GROUNDED_def tie.cand_def alls exs by (simp_all add: ph_def)

end
