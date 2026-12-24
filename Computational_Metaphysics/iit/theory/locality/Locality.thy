(* On what does the status of a system depend? *)
theory Locality imports IIT_Exclusion.Exclusion begin

text \<open>One-shot: only on systems that share a unit with it (and on itself).\<close>
theorem oneshot_local:
  assumes "substrate ov" "phi x = phi' x" "\<And>y. ov x y \<Longrightarrow> phi y = phi' y"
  shows "substrate.ONESHOT ov phi x = substrate.ONESHOT ov phi' x"
  using assms by (auto simp: substrate.ONESHOT_def substrate.cand_def)

text \<open>A chain of overlapping systems s0, s1, ..., sn with falling phi. System i has units i and i+1.\<close>
locale chain = fixes n :: nat
begin
definition link :: "nat \<Rightarrow> nat \<Rightarrow> bool" where "link i j \<longleftrightarrow> {i, i+1} \<inter> {j, j+1} \<noteq> {}"
definition ph :: "nat \<Rightarrow> real" where "ph i = (if i \<le> n then 1 / (real i + 1) else 0)"
definition ph' :: "nat \<Rightarrow> real" where "ph' i = (if i = 0 then 0 else ph i)"   (* silence s0 only *)

lemma link_iff: "link i j \<longleftrightarrow> i = j \<or> i = j + 1 \<or> j = i + 1" unfolding link_def by auto
lemma ph_less: assumes "i \<le> n" "j \<le> n" shows "ph i < ph j \<longleftrightarrow> j < i"
proof -
  have "ph i < ph j \<longleftrightarrow> 1 / (real i + 1) < 1 / (real j + 1)" using assms by (simp add: ph_def)
  also have "\<dots> \<longleftrightarrow> real j + 1 < real i + 1" by (simp add: divide_less_eq less_divide_eq)
  finally show ?thesis by simp
qed

text \<open>Fixed-point property on the chain, for either assignment.\<close>
definition fixp :: "(nat \<Rightarrow> real) \<Rightarrow> (nat \<Rightarrow> bool) \<Rightarrow> bool" where
  "fixp p C \<longleftrightarrow> (\<forall>x. C x \<longleftrightarrow> 0 < p x \<and> \<not> (\<exists>y. C y \<and> link x y \<and> p x < p y))"

lemma pos: "0 < ph i \<longleftrightarrow> i \<le> n" unfolding ph_def by auto

lemma stronger_neighbour:   (* the only stronger neighbour of link i+1 is link i *)
  assumes "Suc i \<le> n" "y \<le> n" "link (Suc i) y" "ph (Suc i) < ph y" shows "y = i"
proof -
  have "y < Suc i" using ph_less[OF assms(1,2)] assms(4) by blast
  thus ?thesis using assms(3) unfolding link_iff by linarith
qed

theorem chain_before: assumes f: "fixp ph C" and "i \<le> n" shows "C i \<longleftrightarrow> even i"
  using assms(2)
proof (induction i)
  case 0
  have "\<not> (\<exists>y. C y \<and> link 0 y \<and> ph 0 < ph y)"
  proof
    assume "\<exists>y. C y \<and> link 0 y \<and> ph 0 < ph y"
    then obtain y where y: "C y" "ph 0 < ph y" by blast
    have "0 < ph y" using f y(1) unfolding fixp_def by blast
    hence "y \<le> n" using pos by blast
    thus False using ph_less[of 0 y] y(2) by simp
  qed
  moreover have "0 < ph 0" using pos[of 0] by simp
  ultimately have "C 0" using f unfolding fixp_def by blast
  thus ?case by simp
next
  case (Suc i)
  have le: "i \<le> n" using Suc.prems by simp
  have "(\<exists>y. C y \<and> link (Suc i) y \<and> ph (Suc i) < ph y) \<longleftrightarrow> C i"
  proof
    assume "\<exists>y. C y \<and> link (Suc i) y \<and> ph (Suc i) < ph y"
    then obtain y where y: "C y" "link (Suc i) y" "ph (Suc i) < ph y" by blast
    have "0 < ph y" using f y(1) unfolding fixp_def by blast
    hence "y \<le> n" using pos by blast
    thus "C i" using stronger_neighbour[OF Suc.prems _ y(2,3)] y(1) by blast
  next
    assume "C i"
    moreover have "link (Suc i) i" unfolding link_iff by simp
    moreover have "ph (Suc i) < ph i" using ph_less[OF Suc.prems le] by simp
    ultimately show "\<exists>y. C y \<and> link (Suc i) y \<and> ph (Suc i) < ph y" by blast
  qed
  moreover have "0 < ph (Suc i)" using pos Suc.prems by blast
  ultimately have "C (Suc i) \<longleftrightarrow> \<not> C i" using f unfolding fixp_def by blast
  thus ?case using Suc.IH[OF le] by simp
qed

theorem chain_after: assumes f: "fixp ph' C" and "Suc i \<le> n" shows "C (Suc i) \<longleftrightarrow> even i"
  using assms(2)
proof (induction i)
  case 0
  have "\<not> (\<exists>y. C y \<and> link (Suc 0) y \<and> ph' (Suc 0) < ph' y)"
  proof
    assume "\<exists>y. C y \<and> link (Suc 0) y \<and> ph' (Suc 0) < ph' y"
    then obtain y where y: "C y" "link (Suc 0) y" "ph' (Suc 0) < ph' y" by blast
    have p: "0 < ph' y" using f y(1) unfolding fixp_def by blast
    hence y0: "y \<noteq> 0" "ph' y = ph y" unfolding ph'_def by (auto split: if_splits)
    hence "y \<le> n" using p pos[of y] by simp
    moreover have "ph (Suc 0) < ph y" using y(3) y0 unfolding ph'_def by simp
    ultimately have "y = 0" using stronger_neighbour[OF 0 _ y(2)] by blast
    thus False using y0 by blast
  qed
  moreover have "0 < ph' (Suc 0)" using pos[of "Suc 0"] 0 unfolding ph'_def by simp
  ultimately have "C (Suc 0)" using f unfolding fixp_def by blast
  thus ?case by simp
next
  case (Suc i)
  have le: "Suc i \<le> n" using Suc.prems by simp
  have "(\<exists>y. C y \<and> link (Suc (Suc i)) y \<and> ph' (Suc (Suc i)) < ph' y) \<longleftrightarrow> C (Suc i)"
  proof
    assume "\<exists>y. C y \<and> link (Suc (Suc i)) y \<and> ph' (Suc (Suc i)) < ph' y"
    then obtain y where y: "C y" "link (Suc (Suc i)) y" "ph' (Suc (Suc i)) < ph' y" by blast
    have p: "0 < ph' y" using f y(1) unfolding fixp_def by blast
    hence y0: "ph' y = ph y" unfolding ph'_def by (auto split: if_splits)
    hence "y \<le> n" using p pos[of y] by simp
    moreover have "ph (Suc (Suc i)) < ph y" using y(3) y0 unfolding ph'_def by simp
    ultimately have "y = Suc i" using stronger_neighbour[OF Suc.prems _ y(2)] by blast
    thus "C (Suc i)" using y(1) by blast
  next
    assume "C (Suc i)"
    moreover have "link (Suc (Suc i)) (Suc i)" unfolding link_iff by simp
    moreover have "ph' (Suc (Suc i)) < ph' (Suc i)"
      using ph_less[OF Suc.prems le] unfolding ph'_def by simp
    ultimately show "\<exists>y. C y \<and> link (Suc (Suc i)) y \<and> ph' (Suc (Suc i)) < ph' y" by blast
  qed
  moreover have "0 < ph' (Suc (Suc i))" using pos[of "Suc (Suc i)"] Suc.prems unfolding ph'_def by simp
  ultimately have "C (Suc (Suc i)) \<longleftrightarrow> \<not> C (Suc i)" using f unfolding fixp_def by blast
  thus ?case using Suc.IH[OF le] by simp
qed

text \<open>Silencing s0 flips every other link, at any distance.\<close>
corollary flip: "fixp ph C \<Longrightarrow> fixp ph' D \<Longrightarrow> Suc i \<le> n \<Longrightarrow> C (Suc i) \<longleftrightarrow> \<not> D (Suc i)"
  using chain_before[of C "Suc i"] chain_after[of D i] by simp
corollary only_overlapping_values_agree: "2 \<le> i \<Longrightarrow> link i y \<Longrightarrow> ph y = ph' y"
  unfolding link_iff ph'_def by auto
end

text \<open>Hence no local rule is both non-overlapping and grounded. Three-link witness, finite type.\<close>
datatype s3 = S0 | S1 | S2
instance s3 :: finite by standard (rule finite_subset[of _ "{S0,S1,S2}"], auto intro: s3.exhaust)
fun cell :: "s3 \<Rightarrow> nat set" where "cell S0 = {0,1}" | "cell S1 = {1,2}" | "cell S2 = {2,3}"
definition o3 where "o3 x y \<longleftrightarrow> cell x \<inter> cell y \<noteq> {}"
definition p3 :: "s3 \<Rightarrow> real" where "p3 s = (case s of S0 \<Rightarrow> 3 | S1 \<Rightarrow> 2 | S2 \<Rightarrow> 1)"
definition q3 :: "s3 \<Rightarrow> real" where "q3 s = (case s of S0 \<Rightarrow> 0 | S1 \<Rightarrow> 2 | S2 \<Rightarrow> 1)"
interpretation P: substrate o3 p3 by unfold_locales (auto simp: o3_def)
interpretation Q: substrate o3 q3 by unfold_locales (auto simp: o3_def)

lemma o3_simps [simp]: "o3 S0 S1" "o3 S1 S0" "o3 S1 S2" "o3 S2 S1" "\<not> o3 S0 S2" "\<not> o3 S2 S0"
  by (auto simp: o3_def)
lemma all3: "(\<forall>x::s3. F x) \<longleftrightarrow> F S0 \<and> F S1 \<and> F S2"
proof
  assume a: "F S0 \<and> F S1 \<and> F S2" show "\<forall>x. F x"
  proof fix x show "F x" using a by (cases x) auto qed
qed blast
lemma ex3: "(\<exists>x::s3. F x) \<longleftrightarrow> F S0 \<or> F S1 \<or> F S2" using all3[of "\<lambda>x. \<not> F x"] by blast

lemma P_ties: "P.NO_TIES" and Q_ties: "Q.NO_TIES"
  by (auto simp: P.NO_TIES_def Q.NO_TIES_def all3 p3_def q3_def)
lemma P_beats: "P.beats y x \<longleftrightarrow> (y = S0 \<and> x = S1) \<or> (y = S1 \<and> x = S2)"
  by (cases x; cases y; simp add: P.beats_def p3_def)
lemma Q_beats: "Q.beats y x \<longleftrightarrow> (y = S1 \<and> x = S0) \<or> (y = S1 \<and> x = S2)"
  by (cases x; cases y; simp add: Q.beats_def q3_def)
lemma P_cand: "P.cand x" by (cases x; simp add: P.cand_def p3_def)
lemma Q_cand: "Q.cand x \<longleftrightarrow> x \<noteq> S0" by (cases x; simp add: Q.cand_def q3_def)

lemma P0: "P.RECUR S0" by (subst P.RECUR_iff) (simp add: P_beats P_cand)
lemma P1: "\<not> P.RECUR S1" by (subst P.RECUR_iff) (use P0 in \<open>auto simp: P_beats\<close>)
lemma P2: "P.RECUR S2" by (subst P.RECUR_iff) (use P1 in \<open>auto simp: P_beats P_cand\<close>)
lemma Q0: "\<not> Q.RECUR S0" by (subst Q.RECUR_iff) (simp add: Q_cand)
lemma Q1: "Q.RECUR S1" by (subst Q.RECUR_iff) (simp add: Q_beats Q_cand)
lemma Q2: "\<not> Q.RECUR S2" by (subst Q.RECUR_iff) (use Q1 in \<open>auto simp: Q_beats\<close>)

theorem no_local_grounded_rule:
  assumes good: "\<And>phi. substrate.NO_TIES o3 phi \<Longrightarrow> substrate.INTEGRATED phi (rule phi)
                   \<and> substrate.NO_OVERLAP o3 (rule phi) \<and> substrate.GROUNDED o3 phi (rule phi)"
      and local: "\<And>phi phi' x. (\<forall>y. o3 x y \<longrightarrow> phi y = phi' y) \<Longrightarrow> rule phi x = rule phi' x"
  shows False
proof -
  have "rule p3 = P.RECUR" using good[OF P_ties] P.characterisation[OF P_ties] by blast
  moreover have "rule q3 = Q.RECUR" using good[OF Q_ties] Q.characterisation[OF Q_ties] by blast
  moreover have "rule p3 S2 = rule q3 S2" by (rule local) (simp add: all3 p3_def q3_def)
  ultimately show False using P2 Q2 by simp
qed

theorem oneshot_ungrounded: "\<not> P.GROUNDED P.ONESHOT"   (* S2 is excluded only by S1, itself excluded *)
proof
  assume "P.GROUNDED P.ONESHOT"
  moreover have "\<not> P.ONESHOT S2" unfolding P.ONESHOT_def by (simp add: all3 p3_def)
  ultimately have "\<exists>y. P.ONESHOT y \<and> P.beats y S2" using P_cand[of S2] unfolding P.GROUNDED_def by simp
  then obtain y where "P.ONESHOT y" "P.beats y S2" by (elim exE conjE)
  hence "P.ONESHOT S1" by (simp add: P_beats)
  moreover have "\<not> P.ONESHOT S1" unfolding P.ONESHOT_def by (simp add: all3 p3_def)
  ultimately show False by simp
qed

end
