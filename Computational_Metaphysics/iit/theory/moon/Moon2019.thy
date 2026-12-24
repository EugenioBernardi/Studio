(* Moon (2019), Entropy 21(4):405: seven-line argument from the exclusion axiom to the postulate,
   at the level of mechanisms. m: mechanism, r: cause-effect repertoire, e: experience.
   con m r e: mechanism m contributes to e by specifying irreducible repertoire r. *)
theory Moon2019 imports Main begin
typedecl m typedecl r typedecl e
consts con :: "m \<Rightarrow> r \<Rightarrow> e \<Rightarrow> bool"  excl :: "e \<Rightarrow> bool"  irr :: "m \<Rightarrow> r \<Rightarrow> nat"
abbreviation contributes where "contributes x \<equiv> \<exists>r e. con x r e"
abbreviation "P1 \<equiv> \<forall>e. excl e"
abbreviation "P3 \<equiv> \<forall>x r r' e. con x r e \<and> con x r' e \<and> r \<noteq> r' \<longrightarrow> \<not> excl e"
abbreviation "P4 \<equiv> \<forall>x r r' e e'. con x r e \<and> con x r' e' \<and> r \<noteq> r' \<and> e \<noteq> e' \<longrightarrow> \<not> excl e \<or> \<not> excl e'"
abbreviation "P5 \<equiv> \<forall>x. contributes x \<longrightarrow> (\<exists>!r. \<exists>e. con x r e)"
abbreviation "P6 \<equiv> \<forall>x r. (\<exists>e. con x r e) \<and> (\<exists>!r. \<exists>e. con x r e) \<longrightarrow> (\<forall>r'. irr x r' \<le> irr x r)"
abbreviation "P7 \<equiv> \<forall>x r e. con x r e \<longrightarrow> (\<forall>r'. irr x r' \<le> irr x r)"

theorem uniqueness_half: "P1 \<Longrightarrow> P3 \<Longrightarrow> P4 \<Longrightarrow> P5" by metis
theorem maximality_half: "P5 \<Longrightarrow> P6 \<Longrightarrow> P7" by blast
lemma lines_1_to_5_do_not_give_7: "P1 \<and> P3 \<and> P4 \<and> P5 \<longrightarrow> P7"
  nitpick [card nat = 3, card = 1-3, expect = genuine] oops
lemma axiom_needed: "P3 \<and> P4 \<and> P6 \<longrightarrow> P7"
  nitpick [card nat = 3, card = 1-3, expect = genuine] oops
end
