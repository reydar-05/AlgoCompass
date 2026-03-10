import pandas as pd
import ast

def load_leetcode_data(filepath: str) -> pd.DataFrame:
    print(f"Loading raw dataset from {filepath}...")
    try:
        # 1. Read the dataset
        df = pd.read_csv(filepath)
        
        # 2. Rename 'related_topics' to 'topics' so apriori_engine.py works seamlessly
        if 'related_topics' in df.columns:
            df = df.rename(columns={'related_topics': 'topics'})
        else:
            raise ValueError("The column 'related_topics' was not found in the CSV.")
            
        # 3. Drop rows where topics are missing (NaN)
        df = df.dropna(subset=['topics'])
        
        # 4. Robust parser: Handles both "['Array', 'Math']" and "Array, Math"
        def parse_topics(val):
            if not isinstance(val, str):
                return []
            
            val = val.strip()
            
            # Check if it looks like a stringified Python list
            if val.startswith('[') and val.endswith(']'):
                try:
                    return ast.literal_eval(val)
                except (ValueError, SyntaxError):
                    pass
            
            # Fallback: treat it as a comma-separated string
            if ',' in val:
                return [t.strip() for t in val.split(',')]
            
            # Single topic edge case
            if val:
                return [val]
                
            return []

        # Apply the parser
        df['topics'] = df['topics'].apply(parse_topics)
        
        # 5. Filter out empty lists to keep the engine fast
        df = df[df['topics'].map(len) > 0]
        
        # 6. Normalize the difficulty column just in case (e.g., "easy" -> "Easy")
        if 'difficulty' in df.columns:
            df['difficulty'] = df['difficulty'].astype(str).str.capitalize()
            
        print(f"Successfully cleaned and loaded {len(df)} problems.")
        return df
        
    except Exception as e:
        print(f"Error loading dataset: {e}")
        return pd.DataFrame()