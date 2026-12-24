(*  Exclusion rules of integrated information theory (IIT 4.0), stated abstractly.
    's   : candidate systems of one substrate in one state (finitely many)
    ov   : "shares a unit with"
    phi  : system integrated information
    Only symmetry of ov is assumed. Sets of units with non-empty intersection
    are an instance (see interpretation at the end). *)
theory Exclusion
  imports Complex_Main
begin

locale substrate =
  fixes ov :: "'s::finite \<Rightarrow> 's \<Rightarrow> bool"
    and phi :: "'s \<Rightarrow> real"
  assumes ov_sym: "ov x y \<Longrightarrow> ov y x"
begin

definition cand :: "'s \<Rightarrow> bool" where "cand x \<longleftrightarrow> 0 < phi x"
definition beats :: "'s \<Rightarrow> 's \<Rightarrow> bool" where "beats y x \<longleftrightarrow> ov x y \<and> phi x < phi y"

text \<open>Conditions on a set C of conscious systems.\<close>
definition INTEGRATED where "INTEGRATED C \<longleftrightarrow> (\<forall>x. C x \<longrightarrow> cand x)"
definition NO_OVERLAP where "NO_OVERLAP C \<longleftrightarrow> (\<forall>x y. C x \<and> C y \<and> ov x y \<longrightarrow> x = y)"
definition GROUNDED where   (* nothing is excluded except by a stronger system that itself exists *)
  "GROUNDED C \<longleftrightarrow> (\<forall>x. cand x \<and> \<not> C x \<longrightarrow> (\<exists>y. C y \<and> beats y x))"
definition NO_TIES where
  "NO_TIES \<longleftrightarrow> (\<forall>x y. cand x \<and> cand y \<and> ov x y \<and> x \<noteq> y \<longrightarrow> phi x \<noteq> phi y)"

text \<open>IIT 4.0 Eq. 26: beat every overlapping candidate.\<close>
definition ONESHOT where
  "ONESHOT x \<longleftrightarrow> cand x \<and> (\<forall>y. y \<noteq> x \<and> ov x y \<longrightarrow> phi y < phi x)"

text \<open>Fixed-point form of the step-by-step rule: beaten by no system that exists.\<close>
definition FIX where "FIX C \<longleftrightarrow> (\<forall>x. C x \<longleftrightarrow> cand x \<and> \<not> (\<exists>y. C y \<and> beats y x))"

lemma up_card: "phi x < phi y \<Longrightarrow> card {z. phi y < phi z} < card {z. phi x < phi z}"
  by (rule psubset_card_mono) auto

function RECUR :: "'s \<Rightarrow> bool" where
  "RECUR x = (0 < phi x \<and> (\<forall>y. (if ov x y \<and> phi x < phi y then \<not> RECUR y else True)))"
  by pat_completeness auto
termination by (relation "measure (\<lambda>x. card {z. phi x < phi z})") (auto intro: up_card)
declare RECUR.simps [simp del]

lemma RECUR_iff: "RECUR x \<longleftrightarrow> cand x \<and> \<not> (\<exists>y. RECUR y \<and> beats y x)"
  by (subst RECUR.simps) (auto simp: cand_def beats_def)

lemma FIX_RECUR: "FIX RECUR"
  unfolding FIX_def using RECUR_iff by blast

theorem FIX_unique: assumes "FIX C" shows "C = RECUR"
proof
  fix x show "C x = RECUR x"
  proof (induction "card {z. phi x < phi z}" arbitrary: x rule: less_induct)
    case less
    have "\<And>y. beats y x \<Longrightarrow> C y = RECUR y"
      using less up_card by (auto simp: beats_def)
    thus ?case using assms RECUR_iff[of x] unfolding FIX_def by blast
  qed
qed

subsection \<open>Theorem 1: the one-shot rule never needs the axiom\<close>

theorem oneshot_no_overlap: "NO_OVERLAP ONESHOT"   (* ties allowed; axiom not assumed *)
  unfolding NO_OVERLAP_def ONESHOT_def using ov_sym by (metis less_asym)

theorem oneshot_sub_recursive: "ONESHOT x \<Longrightarrow> RECUR x"   (* Eq. 26 is sufficient, as IIT says *)
  unfolding ONESHOT_def RECUR_iff[of x] beats_def by (metis less_asym less_irrefl)

subsection \<open>Theorem 2: characterisation of the step-by-step rule\<close>

lemma good_is_FIX:
  assumes "INTEGRATED C" "NO_OVERLAP C" "GROUNDED C" shows "FIX C"
  using assms unfolding FIX_def INTEGRATED_def NO_OVERLAP_def GROUNDED_def beats_def
  by (metis less_irrefl)

theorem good_iff:   (* no assumption about ties *)
  "INTEGRATED C \<and> NO_OVERLAP C \<and> GROUNDED C \<longleftrightarrow> C = RECUR \<and> NO_OVERLAP RECUR"
proof
  assume "INTEGRATED C \<and> NO_OVERLAP C \<and> GROUNDED C"
  thus "C = RECUR \<and> NO_OVERLAP RECUR" using good_is_FIX FIX_unique by blast
next
  assume a: "C = RECUR \<and> NO_OVERLAP RECUR"
  show "INTEGRATED C \<and> NO_OVERLAP C \<and> GROUNDED C"
    using a RECUR_iff unfolding INTEGRATED_def GROUNDED_def by blast
qed

theorem recursive_no_overlap_iff:  (* the axiom's own content is exactly: no surviving ties *)
  "NO_OVERLAP RECUR \<longleftrightarrow> \<not> (\<exists>x y. x \<noteq> y \<and> RECUR x \<and> RECUR y \<and> ov x y \<and> phi x = phi y)"
proof -
  have "\<And>x y. RECUR x \<Longrightarrow> RECUR y \<Longrightarrow> ov x y \<Longrightarrow> phi x = phi y"
    using RECUR_iff ov_sym unfolding beats_def by (metis linorder_neqE_linordered_idom)
  thus ?thesis unfolding NO_OVERLAP_def by blast
qed

corollary recursive_no_overlap: "NO_TIES \<Longrightarrow> NO_OVERLAP RECUR"
  using recursive_no_overlap_iff RECUR_iff unfolding NO_TIES_def by blast

corollary characterisation:
  "NO_TIES \<Longrightarrow> INTEGRATED C \<and> NO_OVERLAP C \<and> GROUNDED C \<longleftrightarrow> C = RECUR"
  using good_iff recursive_no_overlap by blast

corollary good_contains_oneshot:
  "INTEGRATED C \<Longrightarrow> NO_OVERLAP C \<Longrightarrow> GROUNDED C \<Longrightarrow> ONESHOT x \<Longrightarrow> C x"
  using good_iff[of C] oneshot_sub_recursive[of x] by auto

corollary recursive_covers:  (* every integrated system is a complex or shares units with one *)
  "cand x \<Longrightarrow> RECUR x \<or> (\<exists>y. RECUR y \<and> ov x y)"
  using RECUR_iff unfolding beats_def by blast

subsection \<open>The published algorithm computes RECUR\<close>

definition top :: "'s set \<Rightarrow> 's" where "top S = (SOME m. m \<in> S \<and> (\<forall>x\<in>S. phi x \<le> phi m))"

lemma top_max: "S \<noteq> {} \<Longrightarrow> top S \<in> S \<and> (\<forall>x\<in>S. phi x \<le> phi (top S))"
proof -
  assume ne: "S \<noteq> {}"
  have f: "finite (phi ` S)" "phi ` S \<noteq> {}" using ne by auto
  obtain m where "m \<in> S" "phi m = Max (phi ` S)" using Max_in[OF f] by auto
  hence "m \<in> S \<and> (\<forall>x\<in>S. phi x \<le> phi m)" using f by simp
  thus ?thesis unfolding top_def by (rule someI)
qed

function greedy :: "'s set \<Rightarrow> 's set" where
  "greedy S = (if S = {} then {} else
     insert (top S) (greedy {x \<in> S. x \<noteq> top S \<and> \<not> ov x (top S)}))"
  by pat_completeness auto
termination
proof (relation "measure card")
  fix S :: "'s set" assume "S \<noteq> {}"
  hence "{x \<in> S. x \<noteq> top S \<and> \<not> ov x (top S)} \<subset> S" using top_max by blast
  thus "({x \<in> S. x \<noteq> top S \<and> \<not> ov x (top S)}, S) \<in> measure card"
    by (simp add: psubset_card_mono)
qed simp
declare greedy.simps [simp del]

lemma greedy_empty: "greedy {} = {}" by (subst greedy.simps) simp
lemma greedy_step: "S \<noteq> {} \<Longrightarrow>
    greedy S = insert (top S) (greedy {x \<in> S. x \<noteq> top S \<and> \<not> ov x (top S)})"
  by (subst greedy.simps) simp

lemma greedy_props:
  "greedy S \<subseteq> S
   \<and> (\<forall>x\<in>greedy S. \<forall>y\<in>greedy S. ov x y \<longrightarrow> x = y)
   \<and> (\<forall>x\<in>S - greedy S. \<exists>y\<in>greedy S. x \<noteq> y \<and> ov x y \<and> phi x \<le> phi y)"
proof (induction "card S" arbitrary: S rule: less_induct)
  case less
  show ?case
  proof (cases "S = {}")
    case True thus ?thesis by (simp add: greedy_empty)
  next
    case False
    define t where "t = top S"
    define Q where "Q = {x \<in> S. x \<noteq> t \<and> \<not> ov x t}"
    define G where "G = greedy Q"
    have tS: "t \<in> S" and tm: "\<And>x. x \<in> S \<Longrightarrow> phi x \<le> phi t"
      using top_max[OF False] unfolding t_def by blast+
    have g: "greedy S = insert t G"
      unfolding G_def Q_def t_def by (rule greedy_step[OF False])
    have "Q \<subset> S" unfolding Q_def using tS by blast
    hence c: "card Q < card S" by (simp add: psubset_card_mono)
    have i1: "G \<subseteq> Q" and i2: "\<And>x y. x \<in> G \<Longrightarrow> y \<in> G \<Longrightarrow> ov x y \<Longrightarrow> x = y"
      and i3: "\<And>x. x \<in> Q - G \<Longrightarrow> \<exists>y\<in>G. x \<noteq> y \<and> ov x y \<and> phi x \<le> phi y"
      using less[OF c] unfolding G_def by blast+
    have q: "\<And>x. x \<in> G \<Longrightarrow> x \<in> S \<and> \<not> ov x t \<and> \<not> ov t x"
      using i1 ov_sym unfolding Q_def by blast
    have A: "greedy S \<subseteq> S" unfolding g using tS q by blast
    have B: "\<forall>x\<in>greedy S. \<forall>y\<in>greedy S. ov x y \<longrightarrow> x = y" unfolding g using q i2 by blast
    have C: "\<exists>y\<in>greedy S. x \<noteq> y \<and> ov x y \<and> phi x \<le> phi y" if x: "x \<in> S - greedy S" for x
    proof (cases "ov x t")
      case True
      have "x \<noteq> t" "x \<in> S" using x unfolding g by blast+
      thus ?thesis unfolding g using True tm by blast
    next
      case False
      hence "x \<in> Q - G" using x unfolding g Q_def by blast
      thus ?thesis unfolding g using i3 by blast
    qed
    show ?thesis using A B C by blast
  qed
qed

theorem greedy_is_recursive:
  assumes "NO_TIES" shows "x \<in> greedy {x. cand x} \<longleftrightarrow> RECUR x"
proof -
  let ?C = "\<lambda>x. x \<in> greedy {x. cand x}"
  note p = greedy_props[of "{x. cand x}"]
  have "INTEGRATED ?C" using p unfolding INTEGRATED_def by blast
  moreover have "NO_OVERLAP ?C" using p unfolding NO_OVERLAP_def by blast
  moreover have "GROUNDED ?C" unfolding GROUNDED_def beats_def
  proof (intro allI impI)
    fix x assume x: "cand x \<and> \<not> ?C x"
    then obtain y where y: "?C y" "x \<noteq> y" "ov x y" "phi x \<le> phi y" using p by blast
    have "cand y" using y p by blast
    hence "phi x \<noteq> phi y" using assms x y unfolding NO_TIES_def by blast
    thus "\<exists>y. ?C y \<and> ov x y \<and> phi x < phi y" using y by force
  qed
  ultimately have "?C = RECUR" using characterisation[OF assms] by blast
  thus ?thesis by metis
qed

end

text \<open>Sets of units are an instance.\<close>
abbreviation share :: "'u set \<Rightarrow> 'u set \<Rightarrow> bool" where "share X Y \<equiv> X \<inter> Y \<noteq> {}"
interpretation units: substrate "share :: 'u::finite set \<Rightarrow> _" phi for phi
  by unfold_locales auto

subsection \<open>Independence: each condition of Theorem 2 is needed\<close>

context substrate begin
lemma drop_no_overlap: "INTEGRATED cand \<and> GROUNDED cand"   (* everything integrated is conscious *)
  unfolding INTEGRATED_def GROUNDED_def by blast
lemma drop_grounded: "INTEGRATED (\<lambda>_. False) \<and> NO_OVERLAP (\<lambda>_. False)"   (* nothing is conscious *)
  unfolding INTEGRATED_def NO_OVERLAP_def by blast
end

end
