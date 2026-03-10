import pandas as pd

def compute_global_metrics(df: pd.DataFrame):
    exploded = df.explode('topics')
    stats = exploded.groupby('topics').agg(
        frequency=('difficulty', 'count'),
        easy_count=('difficulty', lambda x: (x == 'Easy').sum()),
        medium_count=('difficulty', lambda x: (x == 'Medium').sum()),
        hard_count=('difficulty', lambda x: (x == 'Hard').sum())
    ).to_dict('index')
    return stats