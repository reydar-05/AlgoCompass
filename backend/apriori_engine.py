import pandas as pd
from mlxtend.frequent_patterns import apriori, association_rules
import numpy as np

def mine_association_rules(df: pd.DataFrame, min_support=0.001, min_confidence=0.05):
    print("Mining frequent itemsets... (Strict 1-to-1 mapping, Low Support)")
    
    exploded = df.explode('topics')
    basket = pd.crosstab(exploded.index, exploded['topics']).astype(bool)
    
    # max_len=2 keeps it to 1-to-1 relationships
    frequent_itemsets = apriori(basket, min_support=min_support, use_colnames=True, max_len=2)
    
    if frequent_itemsets.empty:
        print("WARNING: No frequent itemsets found!")
        return pd.DataFrame()

    rules = association_rules(frequent_itemsets, metric="confidence", min_threshold=min_confidence)
    
    if rules.empty:
        print("WARNING: No association rules found!")
        return pd.DataFrame()

    rules["antecedents"] = rules["antecedents"].apply(lambda x: list(x)[0])
    rules["consequents"] = rules["consequents"].apply(lambda x: list(x)[0])
    rules.replace([np.inf, -np.inf], 999, inplace=True)
    
    print(f"SUCCESS: Generated {len(rules)} strict association rules!")
    return rules