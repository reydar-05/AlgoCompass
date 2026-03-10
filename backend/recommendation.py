import pandas as pd

def generate_roadmap(rules_df: pd.DataFrame, target_concept: str):
    if rules_df is None or rules_df.empty:
        return []
        
    # Standard Forward Rules (A -> B)
    matches = rules_df[rules_df['antecedents'] == target_concept]
    
    # FIX 3: The Bidirectional Fallback
    # If standard rules fail (common for 'Array'), find topics that strongly lead INTO the target concept
    if matches.empty:
        matches = rules_df[rules_df['consequents'] == target_concept].copy()
        # Swap columns to map it correctly for the frontend
        matches.rename(columns={'antecedents': 'consequents', 'consequents': 'antecedents'}, inplace=True)

    # Sort by 'lift' instead of 'confidence'. Lift prioritizes true correlation over pure frequency.
    matches = matches.sort_values(by="lift", ascending=False)
    
    roadmap = []
    seen = set()
    
    for _, row in matches.iterrows():
        next_c = row["consequents"]
        
        # Avoid circular logic (Array -> Array) and duplicates
        if next_c not in seen and next_c != target_concept:
            roadmap.append({
                "concept": next_c,
                "confidence": round(row["confidence"] * 100, 1),
                "lift": round(row["lift"], 2)
            })
            seen.add(next_c)
            
        if len(roadmap) >= 5: # Cap at 5 steps
            break
            
    return roadmap

def build_graph_data(rules_df: pd.DataFrame):
    if rules_df is None or rules_df.empty:
        return {"nodes": [], "edges": []}
        
    node_degrees = rules_df['antecedents'].value_counts().add(rules_df['consequents'].value_counts(), fill_value=0)
    
    nodes = [{"id": k, "label": k, "value": int(v)} for k, v in node_degrees.items()]
    
    edges = []
    # Drop lift threshold slightly to ensure the graph looks populated
    for _, row in rules_df[rules_df['lift'] > 1.1].iterrows():
        edges.append({
            "from": row['antecedents'],
            "to": row['consequents'],
            "value": round(row['lift'], 2),
            "title": f"Lift: {round(row['lift'], 2)}"
        })
    return {"nodes": nodes, "edges": edges}

def build_dynamic_graph(rules_df: pd.DataFrame, target_concept: str):
    # Failsafe styling for the target node
    target_node_style = {
        "id": target_concept, "label": target_concept, "value": 30,
        "color": {"background": "#10b981", "border": "#059669"}, 
        "font": {"color": "white", "size": 18, "bold": True}
    }

    if rules_df is None or rules_df.empty:
        return {"nodes": [target_node_style], "edges": []}

    mask = (rules_df['antecedents'] == target_concept) | (rules_df['consequents'] == target_concept)
    sub_rules = rules_df[mask].copy()

    # Keep only the top 10 strongest connections
    sub_rules = sub_rules.sort_values(by="lift", ascending=False).head(10)

    nodes_set = set()
    edges = []

    for _, row in sub_rules.iterrows():
        ant = row['antecedents']
        con = row['consequents']
        nodes_set.add(ant)
        nodes_set.add(con)

        edges.append({
            "from": ant,
            "to": con,
            "value": round(row['lift'], 2),
            "title": f"Lift: {round(row['lift'], 2)}"
        })

    nodes = []
    # If the topic has no connections, force it into the node set anyway
    if len(nodes_set) == 0:
        nodes.append(target_node_style)
        return {"nodes": nodes, "edges": []}

    for node in nodes_set:
        if node == target_concept:
            nodes.append(target_node_style)
        else:
            nodes.append({
                "id": node, "label": node, "value": 15,
                "color": {"background": "#3b82f6", "border": "#1e3a8a"},
                "font": {"color": "white"}
            })

    return {"nodes": nodes, "edges": edges}